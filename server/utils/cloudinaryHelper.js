const cloudinary = require('../config/cloudinary');

// ─── DELETE SINGLE RESOURCE ───────────────────────────────────────────────────

/**
 * @param {string} publicId   - Cloudinary public_id
 * @param {string} resourceType - 'image' | 'video' | 'raw'
 */
exports.deleteResource = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
    });
    return result;
  } catch (err) {
    console.error(`Cloudinary delete failed for ${publicId}:`, err.message);
    return null;
  }
};

// ─── DELETE MULTIPLE RESOURCES ────────────────────────────────────────────────

/**
 * @param {string[]} publicIds
 * @param {string} resourceType
 */
exports.deleteMultipleResources = async (publicIds, resourceType = 'image') => {
  if (!publicIds || publicIds.length === 0) return;
  try {
    const result = await cloudinary.api.delete_resources(publicIds, {
      resource_type: resourceType,
    });
    return result;
  } catch (err) {
    console.error('Cloudinary bulk delete failed:', err.message);
    return null;
  }
};

// ─── DELETE ENTIRE FOLDER ─────────────────────────────────────────────────────

exports.deleteFolder = async (folderPath) => {
  try {
    // Delete all resources in folder first
    await cloudinary.api.delete_resources_by_prefix(folderPath);
    // Then delete the folder itself
    await cloudinary.api.delete_folder(folderPath);
    return true;
  } catch (err) {
    console.error(`Cloudinary folder delete failed for ${folderPath}:`, err.message);
    return false;
  }
};

// ─── EXTRACT PUBLIC ID FROM URL ───────────────────────────────────────────────

/**
 * Extracts the Cloudinary public_id from a full URL
 * e.g. https://res.cloudinary.com/demo/image/upload/v123/lms/thumbnails/thumb_abc.jpg
 *   → lms/thumbnails/thumb_abc
 */
exports.getPublicIdFromUrl = (url, resourceType = 'image') => {
  if (!url) return null;
  try {
    const urlParts = url.split('/');
    const uploadIndex = urlParts.findIndex((p) => p === 'upload');
    if (uploadIndex === -1) return null;

    // Skip version segment (v1234567) if present
    let startIndex = uploadIndex + 1;
    if (urlParts[startIndex] && /^v\d+$/.test(urlParts[startIndex])) {
      startIndex++;
    }

    const pathWithExtension = urlParts.slice(startIndex).join('/');
    // Remove file extension
    const publicId = pathWithExtension.replace(/\.[^/.]+$/, '');
    return publicId;
  } catch {
    return null;
  }
};

// ─── GENERATE SIGNED URL (for private resources) ─────────────────────────────

/**
 * @param {string} publicId
 * @param {number} expiresInSeconds - default 3600 (1 hour)
 */
exports.generateSignedUrl = (publicId, resourceType = 'video', expiresInSeconds = 3600) => {
  const expireAt = Math.floor(Date.now() / 1000) + expiresInSeconds;
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    sign_url: true,
    expires_at: expireAt,
    secure: true,
  });
};

// ─── GET VIDEO METADATA ───────────────────────────────────────────────────────

exports.getVideoMetadata = async (publicId) => {
  try {
    const result = await cloudinary.api.resource(publicId, {
      resource_type: 'video',
      image_metadata: true,
      media_metadata: true,
    });
    return {
      duration: result.duration || 0,        // seconds
      format: result.format,
      size: result.bytes,
      width: result.width,
      height: result.height,
      url: result.secure_url,
    };
  } catch (err) {
    console.error('Cloudinary metadata fetch failed:', err.message);
    return null;
  }
};

// ─── GENERATE VIDEO THUMBNAIL FROM CLOUDINARY ────────────────────────────────

/**
 * Generates a thumbnail image URL from a video public_id at a given time offset
 * @param {string} videoPublicId
 * @param {number} offsetSeconds - timestamp to capture (default: 2s)
 */
exports.generateVideoThumbnail = (videoPublicId, offsetSeconds = 2) => {
  return cloudinary.url(videoPublicId, {
    resource_type: 'video',
    format: 'jpg',
    transformation: [
      { start_offset: offsetSeconds },
      { width: 1280, height: 720, crop: 'fill' },
      { quality: 'auto', fetch_format: 'auto' },
    ],
    secure: true,
  });
};