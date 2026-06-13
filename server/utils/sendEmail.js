const nodemailer = require('nodemailer');

// ─── CREATE REUSABLE TRANSPORTER ──────────────────────────────────────────────

const createTransporter = () => {
  return nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.NODEMAILER_USER,
      pass: process.env.NODEMAILER_PASS, // use Google App Password
    },
  });
};

// ─── BASE EMAIL TEMPLATE ──────────────────────────────────────────────────────

const baseTemplate = (content) => `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>LMS Platform</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: #f4f4f5;
      color: #18181b;
    }
    .wrapper {
      max-width: 600px;
      margin: 40px auto;
      background: #ffffff;
      border-radius: 12px;
      overflow: hidden;
      box-shadow: 0 4px 24px rgba(0,0,0,0.06);
    }
    .header {
      background: #4f46e5;
      padding: 32px 40px;
      text-align: center;
    }
    .header h1 {
      color: #ffffff;
      font-size: 22px;
      font-weight: 600;
      letter-spacing: -0.3px;
    }
    .header p {
      color: #c7d2fe;
      font-size: 13px;
      margin-top: 4px;
    }
    .body {
      padding: 36px 40px;
    }
    .body h2 {
      font-size: 20px;
      font-weight: 600;
      margin-bottom: 12px;
      color: #18181b;
    }
    .body p {
      font-size: 15px;
      line-height: 1.7;
      color: #52525b;
      margin-bottom: 16px;
    }
    .btn {
      display: inline-block;
      background: #4f46e5;
      color: #ffffff !important;
      text-decoration: none;
      padding: 13px 28px;
      border-radius: 8px;
      font-size: 15px;
      font-weight: 500;
      margin: 8px 0 20px;
    }
    .btn:hover {
      background: #4338ca;
    }
    .divider {
      border: none;
      border-top: 1px solid #e4e4e7;
      margin: 24px 0;
    }
    .info-box {
      background: #f4f4f5;
      border-radius: 8px;
      padding: 16px 20px;
      margin: 16px 0;
    }
    .info-box p {
      margin: 0;
      font-size: 14px;
      color: #71717a;
    }
    .footer {
      background: #fafafa;
      padding: 20px 40px;
      text-align: center;
      border-top: 1px solid #e4e4e7;
    }
    .footer p {
      font-size: 12px;
      color: #a1a1aa;
      line-height: 1.6;
    }
    .footer a {
      color: #4f46e5;
      text-decoration: none;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <div class="header">
      <h1>🎓 LMS Platform</h1>
      <p>Online Learning Management System</p>
    </div>
    <div class="body">
      ${content}
    </div>
    <div class="footer">
      <p>
        You received this email because you have an account on LMS Platform.<br/>
        If you didn't request this, you can safely ignore this email.<br/>
        <a href="${process.env.CLIENT_URL}">Visit Platform</a> &nbsp;·&nbsp;
        <a href="${process.env.CLIENT_URL}/unsubscribe">Unsubscribe</a>
      </p>
    </div>
  </div>
</body>
</html>
`;

// ─── CORE SEND EMAIL FUNCTION ─────────────────────────────────────────────────

/**
 * @param {Object} options
 * @param {string} options.to
 * @param {string} options.subject
 * @param {string} options.html
 * @param {string} [options.text]
 * @param {string} [options.from]
 */
exports.sendEmail = async ({ to, subject, html, text, from }) => {
  const transporter = createTransporter();

  const mailOptions = {
    from: from || `"LMS Platform" <${process.env.NODEMAILER_USER}>`,
    to,
    subject,
    html: baseTemplate(html),
    text: text || html.replace(/<[^>]+>/g, ''),
  };

  try {
    await transporter.verify();
    console.log('✅ Mail server connection verified');

    const info = await transporter.sendMail(mailOptions);

    console.log(`✉️ Email sent to ${to} | MessageId: ${info.messageId}`);

    return info;
  } catch (err) {
    console.error(`❌ Email failed to ${to}:`, err.message);
    throw new Error(`Email could not be sent: ${err.message}`);
  }
};

// ─── PRE-BUILT EMAIL TEMPLATES ────────────────────────────────────────────────

// Welcome / Email verification
exports.sendVerificationEmail = async (user, verifyURL) => {
  return exports.sendEmail({
    to: user.email,
    subject: 'Verify your LMS account',
    html: `
      <h2>Welcome, ${user.name}! 👋</h2>
      <p>Thanks for signing up. Please verify your email address to activate your account.</p>
      <a href="${verifyURL}" class="btn">Verify Email Address</a>
      <hr class="divider"/>
      <div class="info-box">
        <p>This link expires in <strong>24 hours</strong>. If you didn't create this account, ignore this email.</p>
      </div>
    `,
  });
};

// Password reset
exports.sendPasswordResetEmail = async (user, resetURL) => {
  return exports.sendEmail({
    to: user.email,
    subject: 'Password Reset Request — LMS Platform',
    html: `
      <h2>Reset your password</h2>
      <p>Hi ${user.name}, we received a request to reset your password.</p>
      <a href="${resetURL}" class="btn">Reset Password</a>
      <hr class="divider"/>
      <div class="info-box">
        <p>This link expires in <strong>15 minutes</strong>. If you didn't request a reset, your account is safe — just ignore this email.</p>
      </div>
    `,
  });
};

// Enrollment confirmation
exports.sendEnrollmentEmail = async (user, course) => {
  return exports.sendEmail({
    to: user.email,
    subject: `You're enrolled: ${course.title}`,
    html: `
      <h2>Enrollment Confirmed! 🎉</h2>
      <p>Hi ${user.name}, you have successfully enrolled in:</p>
      <div class="info-box">
        <p><strong>${course.title}</strong><br/>
        Category: ${course.category}<br/>
        ${course.price > 0 ? `Amount Paid: ₹${course.price}` : 'Free Course'}</p>
      </div>
      <a href="${process.env.CLIENT_URL}/learn/${course._id}" class="btn">Start Learning</a>
      <hr class="divider"/>
      <p>Your progress will be tracked automatically. Good luck! 🚀</p>
    `,
  });
};

// Course approved
exports.sendCourseApprovedEmail = async (instructor, course) => {
  return exports.sendEmail({
    to: instructor.email,
    subject: `Course Approved: ${course.title}`,
    html: `
      <h2>Your course is live! 🎉</h2>
      <p>Hi ${instructor.name}, great news — your course has been reviewed and approved.</p>
      <div class="info-box">
        <p><strong>${course.title}</strong><br/>
        Category: ${course.category}<br/>
        Price: ${course.price > 0 ? `₹${course.price}` : 'Free'}</p>
      </div>
      <a href="${process.env.CLIENT_URL}/courses/${course._id}" class="btn">View Your Course</a>
    `,
  });
};

// Course rejected
exports.sendCourseRejectedEmail = async (instructor, course, reason) => {
  return exports.sendEmail({
    to: instructor.email,
    subject: `Course Needs Revision: ${course.title}`,
    html: `
      <h2>Course Review Feedback</h2>
      <p>Hi ${instructor.name}, your course requires some changes before it can go live.</p>
      <div class="info-box">
        <p><strong>Course:</strong> ${course.title}</p>
        ${reason ? `<p><strong>Reason:</strong> ${reason}</p>` : ''}
      </div>
      <p>Please update your course content and resubmit for review.</p>
      <a href="${process.env.CLIENT_URL}/instructor/courses" class="btn">Edit Course</a>
    `,
  });
};

// Certificate issued
exports.sendCertificateEmail = async (user, course, certificateUrl) => {
  return exports.sendEmail({
    to: user.email,
    subject: `Certificate Earned: ${course.title} 🏆`,
    html: `
      <h2>Congratulations, ${user.name}! 🏆</h2>
      <p>You have successfully completed <strong>${course.title}</strong>.</p>
      <p>Your certificate of completion is ready to download and share.</p>
      <a href="${certificateUrl}" class="btn">Download Certificate</a>
      <hr class="divider"/>
      <div class="info-box">
        <p>Share your achievement on LinkedIn and other platforms to showcase your new skills!</p>
      </div>
    `,
  });
};

// Password changed notification
exports.sendPasswordChangedEmail = async (user) => {
  return exports.sendEmail({
    to: user.email,
    subject: 'Your password was changed',
    html: `
      <h2>Password Changed</h2>
      <p>Hi ${user.name}, your account password was successfully changed.</p>
      <div class="info-box">
        <p>If you did not make this change, please reset your password immediately or contact support.</p>
      </div>
      <a href="${process.env.CLIENT_URL}/forgot-password" class="btn">Reset Password</a>
    `,
  });
};