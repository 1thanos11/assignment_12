import multer from "multer";
import { randomUUID } from "node:crypto";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";

export const fieldValidation = {
  image: ["image/jpeg", "image/png"],
  video: ["video/mp4"],
};
export const upload = ({
  customPath = "general",
  validation = [],
  size = 5,
} = {}) => {
  const storage = multer.diskStorage({
    destination: function (req, file, cb) {
      let fullPath = resolve(`../uploads/${customPath}`);
      if (!existsSync(fullPath)) {
        mkdirSync(fullPath, { recursive: true });
      }

      cb(null, fullPath);
    },
    filename: function (req, file, cb) {
      const uniqueFileName = randomUUID() + "_" + file.originalname;
      file.finalPath = `uploads/${customPath}/${uniqueFileName}`;

      cb(null, uniqueFileName);
    },
  });
  const fileFilter = function (req, file, cb) {
    if (!validation.includes(file.mimetype)) {
      return cb(new Error("invalid file format"), false);
    }

    return cb(null, true);
  };

  return multer({
    fileFilter,
    storage,
    limits: { fileSize: size * 1024 * 1024 },
  });
};
