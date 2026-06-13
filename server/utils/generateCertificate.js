const PDFDocument = require('pdfkit')
const { uploadBufferToCloudinary } = require('../config/cloudinary')
const Certificate = require('../models/Certificate')
const User = require('../models/User')
const Course = require('../models/Course')
const { v4: uuidv4 } = require('uuid')
const { sendCertificateEmail } = require('./sendEmail')

// ─── HELPER: DRAW DECORATIVE BORDER ──────────────────────────────────────────

const drawBorder = (doc) => {
  const margin = 20
  const pageW  = doc.page.width
  const pageH  = doc.page.height

  doc
    .rect(margin, margin, pageW - margin * 2, pageH - margin * 2)
    .lineWidth(3)
    .strokeColor('#4f46e5')
    .stroke()

  doc
    .rect(margin + 8, margin + 8, pageW - (margin + 8) * 2, pageH - (margin + 8) * 2)
    .lineWidth(1)
    .strokeColor('#c7d2fe')
    .stroke()

  const cornerSize = 10
  const corners = [
    [margin - cornerSize / 2,           margin - cornerSize / 2],
    [pageW - margin - cornerSize / 2,   margin - cornerSize / 2],
    [margin - cornerSize / 2,           pageH - margin - cornerSize / 2],
    [pageW - margin - cornerSize / 2,   pageH - margin - cornerSize / 2],
  ]
  corners.forEach(([x, y]) => {
    doc.rect(x, y, cornerSize, cornerSize).fillColor('#4f46e5').fill()
  })
}

// ─── HELPER: DRAW DIVIDER LINE ────────────────────────────────────────────────

const drawDivider = (doc, y) => {
  const pageW = doc.page.width
  doc
    .moveTo(80, y)
    .lineTo(pageW - 80, y)
    .lineWidth(0.5)
    .strokeColor('#a5b4fc')
    .stroke()
}

// ─── MAIN CERTIFICATE GENERATOR ───────────────────────────────────────────────

/**
 * Generates a PDF certificate, uploads to Cloudinary,
 * saves to DB, and sends a notification email.
 *
 * @param {string|ObjectId} studentId
 * @param {string|ObjectId} courseId
 * @returns {Promise<Certificate>}
 */
const generateCertificate = async (studentId, courseId) => {

  // ── Fetch student and course ───────────────────────────────────────────────
  const [student, course] = await Promise.all([
    User.findById(studentId),
    Course.findById(courseId).populate('instructor', 'name'),
  ])

  if (!student) throw new Error(`Student not found: ${studentId}`)
  if (!course)  throw new Error(`Course not found: ${courseId}`)

  // ── Check if certificate already exists ───────────────────────────────────
  const existing = await Certificate.findOne({
    student: studentId,
    course:  courseId,
  })
  if (existing) return existing

  // ── Generate unique certificate ID ────────────────────────────────────────
  const certId    = `LMS-${new Date().getFullYear()}-${uuidv4().slice(0, 8).toUpperCase()}`
  const issuedDate = new Date().toLocaleDateString('en-IN', {
    year: 'numeric', month: 'long', day: 'numeric',
  })

  // ── Build PDF in memory ───────────────────────────────────────────────────
  const doc = new PDFDocument({
    size:    'A4',
    layout:  'landscape',
    margins: { top: 40, bottom: 40, left: 40, right: 40 },
  })

  const chunks = []
  doc.on('data', (chunk) => chunks.push(chunk))

  const pageW   = doc.page.width
  const centerX = pageW / 2

  // Background
  doc.rect(0, 0, pageW, doc.page.height).fillColor('#fafafa').fill()

  // Border
  drawBorder(doc)

  // Platform name
  doc
    .font('Helvetica-Bold')
    .fontSize(13)
    .fillColor('#6366f1')
    .text('LMS PLATFORM', 0, 55, { align: 'center', width: pageW })

  // Main heading
  doc
    .font('Helvetica-Bold')
    .fontSize(36)
    .fillColor('#1e1b4b')
    .text('CERTIFICATE OF COMPLETION', 0, 90, { align: 'center', width: pageW })

  drawDivider(doc, 145)

  // Subheading
  doc
    .font('Helvetica')
    .fontSize(14)
    .fillColor('#52525b')
    .text('This is to proudly certify that', 0, 162, { align: 'center', width: pageW })

  // Student name
  doc
    .font('Helvetica-Bold')
    .fontSize(34)
    .fillColor('#4f46e5')
    .text(student.name, 0, 190, { align: 'center', width: pageW })

  // Underline below name
  const nameWidth = doc.widthOfString(student.name, { fontSize: 34 })
  const nameX     = centerX - nameWidth / 2
  doc
    .moveTo(nameX, 232)
    .lineTo(nameX + nameWidth, 232)
    .lineWidth(1.5)
    .strokeColor('#4f46e5')
    .stroke()

  // Completion text
  doc
    .font('Helvetica')
    .fontSize(14)
    .fillColor('#52525b')
    .text('has successfully completed the course', 0, 248, { align: 'center', width: pageW })

  // Course title
  doc
    .font('Helvetica-Bold')
    .fontSize(22)
    .fillColor('#1e1b4b')
    .text(`"${course.title}"`, 60, 278, { align: 'center', width: pageW - 120 })

  // Category badge
  const badgeW = 200
  const badgeX = centerX - badgeW / 2
  doc.rect(badgeX, 315, badgeW, 24).fillColor('#ede9fe').fill()
  doc
    .font('Helvetica')
    .fontSize(11)
    .fillColor('#4f46e5')
    .text(`Category: ${course.category}`, badgeX, 321, { width: badgeW, align: 'center' })

  drawDivider(doc, 360)

  // Footer row: Instructor | Date | Certificate ID
  const col1X    = 120
  const col2X    = centerX - 60
  const col3X    = pageW - 280
  const footerY  = 375

  // Instructor
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#18181b')
    .text('INSTRUCTOR', col1X, footerY, { width: 180, align: 'center' })
  doc.font('Helvetica').fontSize(13).fillColor('#4f46e5')
    .text(course.instructor.name, col1X, footerY + 18, { width: 180, align: 'center' })
  doc.moveTo(col1X, footerY + 42).lineTo(col1X + 180, footerY + 42)
    .lineWidth(0.5).strokeColor('#a5b4fc').stroke()

  // Date
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#18181b')
    .text('DATE OF ISSUE', col2X, footerY, { width: 180, align: 'center' })
  doc.font('Helvetica').fontSize(12).fillColor('#52525b')
    .text(issuedDate, col2X, footerY + 18, { width: 180, align: 'center' })
  doc.moveTo(col2X, footerY + 42).lineTo(col2X + 180, footerY + 42)
    .lineWidth(0.5).strokeColor('#a5b4fc').stroke()

  // Certificate ID
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#18181b')
    .text('CERTIFICATE ID', col3X, footerY, { width: 180, align: 'center' })
  doc.font('Helvetica').fontSize(11).fillColor('#52525b')
    .text(certId, col3X, footerY + 18, { width: 180, align: 'center' })
  doc.moveTo(col3X, footerY + 42).lineTo(col3X + 180, footerY + 42)
    .lineWidth(0.5).strokeColor('#a5b4fc').stroke()

  // Verify URL
  doc
    .font('Helvetica')
    .fontSize(10)
    .fillColor('#a1a1aa')
    .text(
      `Verify this certificate at: ${process.env.CLIENT_URL}/verify-certificate/${certId}`,
      0,
      doc.page.height - 55,
      { align: 'center', width: pageW }
    )

  doc.end()

  // ── Wait for PDF stream to finish ─────────────────────────────────────────
  await new Promise((resolve) => doc.on('end', resolve))
  const pdfBuffer = Buffer.concat(chunks)

  // ── Upload PDF buffer to Cloudinary ───────────────────────────────────────
  const uploadResult = await uploadBufferToCloudinary(pdfBuffer, {
    folder:        'lms/certificates',
    resource_type: 'raw',
    public_id:     certId,
    format:        'pdf',
    access_mode:   'public',
  })

  // ── Save certificate record to DB ─────────────────────────────────────────
  const certificate = await Certificate.create({
    student:        studentId,
    course:         courseId,
    certificateUrl: uploadResult.secure_url,
    certificateId:  certId,
    issuedAt:       new Date(),
  })

  // ── Send notification email (non-blocking) ────────────────────────────────
  sendCertificateEmail(student, course, uploadResult.secure_url).catch((err) =>
    console.error('Certificate email failed:', err.message)
  )

  console.log(`✅ Certificate generated: ${certId} for ${student.name} — ${course.title}`)
  return certificate
}

module.exports = generateCertificate