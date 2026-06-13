const multer = require('multer')
const { CloudinaryStorage } = require('multer-storage-cloudinary')
const { cloudinary } = require('../config/cloudinary')

// ═════════════════════════════════════════════════════════════════════════════
// CLOUDINARY STORAGE CONFIGURATIONS
// ═════════════════════════════════════════════════════════════════════════════

// ─── 1. VIDEO STORAGE — lecture uploads ───────────────────────────────────────

const videoStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder:          'lms/lectures',
    resource_type:   'video',
    allowed_formats: ['mp4', 'webm', 'mov', 'avi', 'mkv'],
    public_id:       `lecture_${req.user._id}_${Date.now()}`,
    transformation:  [{ quality: 'auto', fetch_format: 'auto' }],
  }),
})

// ─── 2. THUMBNAIL STORAGE — course cover images ───────────────────────────────

const thumbnailStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder:          'lms/thumbnails',
    resource_type:   'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    public_id:       `thumb_${req.user._id}_${Date.now()}`,
    transformation:  [
      { width: 1280, height: 720, crop: 'fill', gravity: 'auto' },
      { quality: 'auto', fetch_format: 'auto' },
    ],
  }),
})

// ─── 3. AVATAR STORAGE — user profile pictures ───────────────────────────────

const avatarStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder:          'lms/avatars',
    resource_type:   'image',
    allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
    public_id:       `avatar_${req.user._id}`,
    overwrite:       true,
    invalidate:      true,
    transformation:  [
      { width: 300, height: 300, crop: 'fill', gravity: 'face' },
      { quality: 'auto', fetch_format: 'auto' },
    ],
  }),
})

// ─── 4. DOCUMENT STORAGE — lecture resources ──────────────────────────────────

const documentStorage = new CloudinaryStorage({
  cloudinary,
  params: async (req, file) => ({
    folder:          'lms/resources',
    resource_type:   'raw',
    allowed_formats: ['pdf', 'doc', 'docx', 'ppt', 'pptx', 'zip', 'txt'],
    public_id:       `resource_${req.user._id}_${Date.now()}`,
  }),
})

// ═════════════════════════════════════════════════════════════════════════════
// FILE FILTERS
// ═════════════════════════════════════════════════════════════════════════════

const videoFilter = (req, file, cb) => {
  const allowed = [
    'video/mp4',
    'video/webm',
    'video/quicktime',
    'video/x-msvideo',
    'video/x-matroska',
  ]
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(
      new Error('Invalid file type. Only MP4, WebM, MOV, AVI, MKV videos are allowed.'),
      false
    )
  }
}

const imageFilter = (req, file, cb) => {
  const allowed = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ]
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(
      new Error('Invalid file type. Only JPEG, PNG, and WebP images are allowed.'),
      false
    )
  }
}

const documentFilter = (req, file, cb) => {
  const allowed = [
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-powerpoint',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/zip',
    'text/plain',
  ]
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(
      new Error('Invalid file type. Only PDF, DOC, DOCX, PPT, PPTX, ZIP, TXT are allowed.'),
      false
    )
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// MULTER UPLOAD INSTANCES
// ═════════════════════════════════════════════════════════════════════════════

// Single video lecture — max 500 MB
exports.uploadVideo = multer({
  storage:    videoStorage,
  fileFilter: videoFilter,
  limits:     { fileSize: 500 * 1024 * 1024 },
}).single('video')

// Single course thumbnail — max 5 MB
exports.uploadThumbnail = multer({
  storage:    thumbnailStorage,
  fileFilter: imageFilter,
  limits:     { fileSize: 5 * 1024 * 1024 },
}).single('thumbnail')

// Single user avatar — max 2 MB
exports.uploadAvatar = multer({
  storage:    avatarStorage,
  fileFilter: imageFilter,
  limits:     { fileSize: 2 * 1024 * 1024 },
}).single('avatar')

// Single lecture resource document — max 20 MB
exports.uploadDocument = multer({
  storage:    documentStorage,
  fileFilter: documentFilter,
  limits:     { fileSize: 20 * 1024 * 1024 },
}).single('document')

// Multiple images — max 5 files, 5 MB each
exports.uploadMultipleImages = multer({
  storage:    thumbnailStorage,
  fileFilter: imageFilter,
  limits:     { fileSize: 5 * 1024 * 1024 },
}).array('images', 5)

// ═════════════════════════════════════════════════════════════════════════════
// MULTER ERROR HANDLER WRAPPER
// ═════════════════════════════════════════════════════════════════════════════

/**
 * Wraps any multer upload function to catch MulterError and
 * return a clean JSON response instead of crashing the server.
 *
 * Usage in routes:
 *   router.post('/upload', handleUploadError(uploadVideo), controller)
 */
exports.handleUploadError = (uploadFn) => {
  return (req, res, next) => {
    uploadFn(req, res, (err) => {

      if (err instanceof multer.MulterError) {
        const messages = {
          LIMIT_FILE_SIZE:
            'File is too large. Please upload a smaller file.',
          LIMIT_FILE_COUNT:
            'Too many files uploaded at once.',
          LIMIT_UNEXPECTED_FILE:
            `Unexpected field name: "${err.field}". Check your form field names.`,
          LIMIT_PART_COUNT:
            'Too many parts in the multipart request.',
          LIMIT_FIELD_KEY:
            'Field name is too long.',
          LIMIT_FIELD_VALUE:
            'Field value is too long.',
          LIMIT_FIELD_COUNT:
            'Too many fields in the request.',
        }
        return res.status(400).json({
          success: false,
          message: messages[err.code] || `Upload error: ${err.message}`,
          code:    err.code,
        })
      }

      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || 'File upload failed.',
        })
      }

      next()
    })
  }
}