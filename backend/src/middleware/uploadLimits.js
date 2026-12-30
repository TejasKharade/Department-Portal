const multer = require("multer");
const fs = require("node:fs/promises");

const MB = 1024 * 1024;
const uploadPolicies = {
  lab: { bytes: 5 * MB, files: 10, label: "Lab submission", sizeLabel: "5 MB" },
  leave: { bytes: 3 * MB, files: 5, label: "Leave proof", sizeLabel: "3 MB" },
  material: { bytes: 50 * MB, label: "Study material", sizeLabel: "50 MB" }
};

function uploadOptions(kind) {
  const policy = uploadPolicies[kind];
  return { limits: {
    // Material files must be strictly smaller than 50 MB.
    fileSize: policy.bytes + (kind === "material" ? 0 : 1),
    ...(policy.files ? { files: policy.files } : {})
  } };
}

function uploadLimitResponse(res, message) {
  return res.status(413).json({ success: false, code: "UPLOAD_LIMIT_EXCEEDED", message });
}

function handleUploadLimits(upload, kind) {
  const policy = uploadPolicies[kind];
  return (req, res, next) => upload(req, res, (error) => {
    if (!error) {
      const files = Array.isArray(req.files) ? req.files : [];
      const oversized = files.some((file) => kind === "material" ? file.size >= policy.bytes : file.size > policy.bytes);
      if (!oversized) return next();
      // Multer may accept a file exactly at its streaming limit. Remove any
      // staged disk files before rejecting the complete upload.
      return Promise.allSettled(files.filter((file) => file.path).map((file) => fs.unlink(file.path)))
        .then(() => {
          const rule = kind === "material" ? "smaller than 50 MB" : `at most ${policy.sizeLabel}`;
          return uploadLimitResponse(res, `${policy.label} files must be ${rule} each.`);
        });
    }
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        const rule = kind === "material" ? "smaller than 50 MB" : `at most ${policy.sizeLabel}`;
        return uploadLimitResponse(res, `${policy.label} files must be ${rule} each.`);
      }
      if (error.code === "LIMIT_FILE_COUNT" && policy.files) {
        return uploadLimitResponse(res, `You can upload up to ${policy.files} ${kind === "leave" ? "proof" : "lab submission"} files.`);
      }
      return res.status(400).json({ success: false, message: error.message });
    }
    return next(error);
  });
}

module.exports = { uploadPolicies, uploadOptions, uploadLimitResponse, handleUploadLimits };
