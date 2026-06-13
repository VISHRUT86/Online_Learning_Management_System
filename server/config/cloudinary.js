require('dotenv').config() // Safety net — ensures .env is loaded even if called before server.js dotenv line

const cloudinary = require('cloudinary').v2
const { CloudinaryStorage } = require('multer-storage-cloudinary')
const multer = require('multer')

// ─── VALIDATE ENVIRONMENT VARIABLES ──────────────────────────────────────────

const requiredEnvVars = [
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
]

const missingVars = requiredEnvVars.filter((v) => !process.env[v])
if (missingVars.length > 0) {
  console.error('❌ Missing Cloudinary environment variables:', missingVars.join(', '))
  console.error('   Check your server/.env file and make sure these are set.')
  process.exit(1)
}

// ─── CONFIGURE CLOUDINARY SDK ─────────────────────────────────────────────────

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure:     true,
})

// ─── VERIFY CONNECTION ON STARTUP ─────────────────────────────────────────────

const verifyCloudinaryConnection = async () => {
  try {
    const result = await cloudinary.api.ping()
    if (result && result.status === 'ok') {
      console.log('✅ Cloudinary connected successfully')
    } else {
      console.warn('⚠️  Cloudinary ping returned unexpected response:', result)
    }
  } catch (err) {
    // Print the full error so you can see exactly what is wrong
    console.error('❌ Cloudinary connection failed.')
    console.error('   Error message :', err.message || 'No message')
    console.error('   HTTP code     :', err.http_code || 'N/A')
    console.error('   Cloud name    :', process.env.CLOUDINARY_CLOUD_NAME)
    console.error('   API key       :', process.env.CLOUDINARY_API_KEY ? '*** set ***' : 'NOT SET')
    console.error('   API secret    :', process.env.CLOUDINARY_API_SECRET ? '*** set ***' : 'NOT SET')
    console.error('')
    console.error('   Fix: Check your CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY,')
    console.error('        and CLOUDINARY_API_SECRET in your server/.env file.')
    // Do NOT call process.exit(1) here — let the server start so you can debug
  }
}

verifyCloudinaryConnection()

// ═════════════════════════════════════════════════════════════════════════════
// CLOUDINARY STORAGE CONFIGURATIONS
// ═════════════════════════════════════════════════════════════════════════════

// ─── 1. VIDEO STORAGE ─────────────────────────────────────────────────────────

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

// ─── 2. THUMBNAIL STORAGE ─────────────────────────────────────────────────────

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

// ─── 3. AVATAR STORAGE ────────────────────────────────────────────────────────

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

// ─── 4. DOCUMENT STORAGE ──────────────────────────────────────────────────────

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
    cb(new Error('Invalid video format. Allowed: MP4, WebM, MOV, AVI, MKV.'), false)
  }
}

const imageFilter = (req, file, cb) => {
  const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
  if (allowed.includes(file.mimetype)) {
    cb(null, true)
  } else {
    cb(new Error('Invalid image format. Allowed: JPEG, PNG, WebP.'), false)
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
    cb(new Error('Invalid file type. Allowed: PDF, DOC, DOCX, PPT, PPTX, ZIP, TXT.'), false)
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// MULTER UPLOAD INSTANCES
// ═════════════════════════════════════════════════════════════════════════════

const uploadVideo = multer({
  storage:    videoStorage,
  fileFilter: videoFilter,
  limits:     { fileSize: 500 * 1024 * 1024 },
}).single('video')

const uploadThumbnail = multer({
  storage:    thumbnailStorage,
  fileFilter: imageFilter,
  limits:     { fileSize: 5 * 1024 * 1024 },
}).single('thumbnail')

const uploadAvatar = multer({
  storage:    avatarStorage,
  fileFilter: imageFilter,
  limits:     { fileSize: 2 * 1024 * 1024 },
}).single('avatar')

const uploadDocument = multer({
  storage:    documentStorage,
  fileFilter: documentFilter,
  limits:     { fileSize: 20 * 1024 * 1024 },
}).single('document')

const uploadMultipleImages = multer({
  storage:    thumbnailStorage,
  fileFilter: imageFilter,
  limits:     { fileSize: 5 * 1024 * 1024 },
}).array('images', 5)

// ═════════════════════════════════════════════════════════════════════════════
// MULTER ERROR HANDLER WRAPPER
// ═════════════════════════════════════════════════════════════════════════════

const handleUpload = (uploadFn) => (req, res, next) => {
  uploadFn(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const messages = {
        LIMIT_FILE_SIZE:       'File is too large. Please upload a smaller file.',
        LIMIT_FILE_COUNT:      'Too many files uploaded at once.',
        LIMIT_UNEXPECTED_FILE: `Unexpected field name: "${err.field}".`,
        LIMIT_PART_COUNT:      'Too many parts in the multipart request.',
        LIMIT_FIELD_KEY:       'Field name is too long.',
        LIMIT_FIELD_VALUE:     'Field value is too long.',
        LIMIT_FIELD_COUNT:     'Too many fields in the request.',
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

// ═════════════════════════════════════════════════════════════════════════════
// DIRECT CLOUDINARY HELPERS
// ═════════════════════════════════════════════════════════════════════════════

const uploadBufferToCloudinary = (buffer, options = {}) => {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) reject(err)
      else resolve(result)
    })
    stream.end(buffer)
  })
}

const uploadFileToCloudinary = (filePath, options = {}) => {
  return cloudinary.uploader.upload(filePath, {
    use_filename:    true,
    unique_filename: true,
    ...options,
  })
}

const deleteFromCloudinary = async (publicId, resourceType = 'image') => {
  try {
    const result = await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType,
      invalidate:    true,
    })
    return result
  } catch (err) {
    console.error(`Cloudinary delete error [${publicId}]:`, err.message)
    throw err
  }
}

const deleteMultipleFromCloudinary = async (publicIds, resourceType = 'image') => {
  if (!publicIds || publicIds.length === 0) return { deleted: {} }
  try {
    return await cloudinary.api.delete_resources(publicIds, {
      resource_type: resourceType,
      invalidate:    true,
    })
  } catch (err) {
    console.error('Cloudinary bulk delete error:', err.message)
    throw err
  }
}

const getPublicIdFromUrl = (url) => {
  if (!url || typeof url !== 'string') return null
  try {
    const parts     = url.split('/')
    const uploadIdx = parts.indexOf('upload')
    if (uploadIdx === -1) return null
    let start = uploadIdx + 1
    if (parts[start] && /^v\d+$/.test(parts[start])) start++
    const withExt = parts.slice(start).join('/')
    return withExt.replace(/\.[^/.]+$/, '')
  } catch {
    return null
  }
}

const generateSecureUrl = (publicId, resourceType = 'video', expiresInSeconds = 3600) => {
  return cloudinary.url(publicId, {
    resource_type: resourceType,
    sign_url:      true,
    expires_at:    Math.floor(Date.now() / 1000) + expiresInSeconds,
    secure:        true,
  })
}

const getVideoThumbnailUrl = (videoPublicId, offsetSeconds = 2) => {
  return cloudinary.url(videoPublicId, {
    resource_type:  'video',
    format:         'jpg',
    transformation: [
      { start_offset: offsetSeconds },
      { width: 1280, height: 720, crop: 'fill' },
      { quality: 'auto', fetch_format: 'auto' },
    ],
    secure: true,
  })
}

const getVideoMetadata = async (publicId) => {
  try {
    const result = await cloudinary.api.resource(publicId, {
      resource_type:  'video',
      media_metadata: true,
    })
    return {
      duration: result.duration || 0,
      format:   result.format,
      size:     result.bytes,
      width:    result.width,
      height:   result.height,
      url:      result.secure_url,
      publicId: result.public_id,
    }
  } catch (err) {
    console.error('Cloudinary getVideoMetadata error:', err.message)
    return null
  }
}

// ═════════════════════════════════════════════════════════════════════════════
// EXPORTS
// ═════════════════════════════════════════════════════════════════════════════

module.exports = {
  cloudinary,
  uploadVideo,
  uploadThumbnail,
  uploadAvatar,
  uploadDocument,
  uploadMultipleImages,
  handleUpload,
  uploadBufferToCloudinary,
  uploadFileToCloudinary,
  deleteFromCloudinary,
  deleteMultipleFromCloudinary,
  getPublicIdFromUrl,
  generateSecureUrl,
  getVideoThumbnailUrl,
  getVideoMetadata,
}