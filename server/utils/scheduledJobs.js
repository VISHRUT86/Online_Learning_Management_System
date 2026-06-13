const cron = require('node-cron');
const User = require('../models/User');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');

// ─── SCHEDULED JOBS ───────────────────────────────────────────────────────────
// Uses node-cron: https://www.npmjs.com/package/node-cron
// Install: npm install node-cron

/**
 * Initialise all scheduled background jobs.
 * Call this once from server.js after DB connects:
 *   const { initScheduledJobs } = require('./utils/scheduledJobs');
 *   initScheduledJobs();
 */
exports.initScheduledJobs = () => {
  console.log('⏰ Scheduled jobs initialised');

  // ── Job 1: Clean up expired password reset tokens (every hour) ─────────────
  cron.schedule('0 * * * *', async () => {
    try {
      const result = await User.updateMany(
        { resetPasswordExpire: { $lt: Date.now() } },
        { $unset: { resetPasswordToken: '', resetPasswordExpire: '' } }
      );
      if (result.modifiedCount > 0) {
        console.log(`🧹 Cleared ${result.modifiedCount} expired password reset tokens`);
      }
    } catch (err) {
      console.error('Job: clean reset tokens failed:', err.message);
    }
  });

  // ── Job 2: Clean up unverified accounts older than 24h (daily at midnight) ──
  cron.schedule('0 0 * * *', async () => {
    try {
      const cutoff = new Date(Date.now() - 24 * 60 * 60 * 1000);
      const result = await User.deleteMany({
        isEmailVerified: false,
        createdAt: { $lt: cutoff },
        emailVerifyToken: { $exists: true },
      });
      if (result.deletedCount > 0) {
        console.log(`🧹 Removed ${result.deletedCount} unverified accounts`);
      }
    } catch (err) {
      console.error('Job: clean unverified accounts failed:', err.message);
    }
  });

  // ── Job 3: Sync enrollment counts on courses (daily at 2 AM) ────────────────
  cron.schedule('0 2 * * *', async () => {
    try {
      const courses = await Course.find({ status: 'published' }).select('_id');
      let updated = 0;
      for (const course of courses) {
        const count = await Enrollment.countDocuments({ course: course._id, isActive: true });
        await Course.findByIdAndUpdate(course._id, { enrollmentCount: count });
        updated++;
      }
      console.log(`🔄 Synced enrollment counts for ${updated} courses`);
    } catch (err) {
      console.error('Job: sync enrollment counts failed:', err.message);
    }
  });

  // ── Job 4: Log daily platform statistics (daily at 6 AM) ───────────────────
  cron.schedule('0 6 * * *', async () => {
    try {
      const [users, courses, enrollments] = await Promise.all([
        User.countDocuments(),
        Course.countDocuments({ status: 'published' }),
        Enrollment.countDocuments(),
      ]);
      console.log(
        `📊 Daily Stats — Users: ${users} | Published Courses: ${courses} | Enrollments: ${enrollments}`
      );
    } catch (err) {
      console.error('Job: daily stats failed:', err.message);
    }
  });
};