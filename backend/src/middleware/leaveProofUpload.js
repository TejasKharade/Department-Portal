const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const { uploadOptions, handleUploadLimits } = require("./uploadLimits");

const uploadDirectory = path.join(
  __dirname,
  "../../uploads/leave-proofs"
);

fs.mkdirSync(uploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDirectory);
  },

  filename: (req, file, cb) => {
    const extension = path.extname(file.originalname);

    cb(null, `${randomUUID()}${extension}`);
  }
});

const upload = multer({ storage, ...uploadOptions("leave") });

module.exports = handleUploadLimits(upload.array("proofFiles"), "leave");
