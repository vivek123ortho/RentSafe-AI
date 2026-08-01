import cloudinary from "../config/cloudinary.js";
import streamifier from "streamifier";

/**
 * Uploads a single in-memory file buffer (from multer) to Cloudinary.
 * Returns { url, publicId } for storage in the Property document.
 */
export const uploadBufferToCloudinary = (buffer, folder = "rentsafe-ai/properties") => {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
};

/**
 * Uploads multiple files in parallel. Used when creating/updating a property
 * with several images at once.
 */
export const uploadMultipleToCloudinary = async (files, folder) => {
  return Promise.all(files.map((file) => uploadBufferToCloudinary(file.buffer, folder)));
};

export const deleteFromCloudinary = async (publicId) => {
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error(`Failed to delete Cloudinary asset ${publicId}:`, error.message);
  }
};
