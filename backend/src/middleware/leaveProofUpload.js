import { fileURLToPath } from "node:url";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { uploadOptions, handleUploadLimits } from "./uploadLimits.js";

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

export default handleUploadLimits(upload.array("proofFiles"), "leave");
