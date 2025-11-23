import multer from 'multer';
import path from 'path';
import { AppError } from './errorHandler.js';

// Configure multer for memory storage
const storage = multer.memoryStorage();

// File filter
const fileFilter = (req, file, cb) => {
  // Allowed file types
  const allowedTypes = {
    image: /jpeg|jpg|png|gif|webp/,
    document: /pdf|doc|docx|xls|xlsx|ppt|pptx|txt/,
    video: /mp4|avi|mov|wmv/,
    audio: /mp3|wav|ogg/
  };

  const ext = path.extname(file.originalname).toLowerCase().slice(1);
  
  let isAllowed = false;
  for (const type in allowedTypes) {
    if (allowedTypes[type].test(ext)) {
      isAllowed = true;
      break;
    }
  }

  if (isAllowed) {
    cb(null, true);
  } else {
    cb(new AppError('Invalid file type. Only images, documents, videos, and audio files are allowed.', 400), false);
  }
};

// Multer upload configuration
export const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Multiple file upload configurations
export const uploadSingle = (fieldName) => upload.single(fieldName);
export const uploadMultiple = (fieldName, maxCount = 5) => upload.array(fieldName, maxCount);
export const uploadFields = (fields) => upload.fields(fields);

