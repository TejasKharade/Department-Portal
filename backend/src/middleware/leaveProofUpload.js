<<<<<<< HEAD
import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
=======
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { randomUUID } = require("crypto");
const { uploadOptions, handleUploadLimits } = require("./uploadLimits");
>>>>>>> origin/main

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

<<<<<<< HEAD
export default upload.array("proofFiles");
=======
module.exports = handleUploadLimits(upload.array("proofFiles"), "leave");
>>>>>>> origin/main
