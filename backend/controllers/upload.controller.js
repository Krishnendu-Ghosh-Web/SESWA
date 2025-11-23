import {
  uploadToCloudinary,
  uploadMultipleToCloudinary,
  deleteFromCloudinary,
  getFileType
} from '../utils/fileUpload.js';
import { AppError } from '../middleware/errorHandler.js';

// @desc    Upload single file
// @route   POST /api/upload/single
// @access  Private
export const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return next(new AppError('Please upload a file', 400));
    }

    const { folder = 'seswa' } = req.body;

    // Upload to Cloudinary
    const result = await uploadToCloudinary(req.file, folder);

    res.status(200).json({
      success: true,
      data: {
        url: result.url,
        publicId: result.publicId,
        format: result.format,
        size: result.size,
        type: getFileType(req.file.mimetype),
        fileName: req.file.originalname
      }
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Upload multiple files
// @route   POST /api/upload/multiple
// @access  Private
export const uploadMultipleFiles = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return next(new AppError('Please upload at least one file', 400));
    }

    const { folder = 'seswa' } = req.body;

    // Upload all files to Cloudinary
    const results = await uploadMultipleToCloudinary(req.files, folder);

    const files = results.map((result, index) => ({
      url: result.url,
      publicId: result.publicId,
      format: result.format,
      size: result.size,
      type: getFileType(req.files[index].mimetype),
      fileName: req.files[index].originalname
    }));

    res.status(200).json({
      success: true,
      count: files.length,
      data: files
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete file
// @route   DELETE /api/upload/:publicId
// @access  Private
export const deleteFile = async (req, res, next) => {
  try {
    const { publicId } = req.params;

    // Decode publicId (it might be URL encoded)
    const decodedPublicId = decodeURIComponent(publicId);

    await deleteFromCloudinary(decodedPublicId);

    res.status(200).json({
      success: true,
      message: 'File deleted successfully'
    });
  } catch (error) {
    next(error);
  }
};

