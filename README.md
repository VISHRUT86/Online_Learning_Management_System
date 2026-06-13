# Online Learning Platform

A full-stack Learning Management System built with React, Node.js, Express, MongoDB, JWT authentication, role-based access control, course management, quizzes, progress tracking, certificates, and Cloudinary-based media upload.

## Features

- User authentication and authorization
- Student, Instructor, and Admin dashboards
- Course creation and management
- Lecture/video upload using Cloudinary
- Course enrollment system
- Quiz creation and submission
- Student progress tracking
- Certificate generation and verification
- Secure backend with JWT, rate limiting, sanitization, and error handling

## Tech Stack

### Frontend
React, Vite, Redux Toolkit, Tailwind CSS, Axios

### Backend
Node.js, Express.js, MongoDB, Mongoose, JWT, Bcrypt, Cloudinary, Multer

### Security
Role-based access control, Helmet, Rate Limiting, MongoDB sanitization, XSS protection

## Project Structure

```text
on/
├── server/                         ← Backend
│   ├── config/
│   │   ├── db.js                   ← MongoDB connection
│   │   └── cloudinary.js           ← Cloudinary config
│   ├── models/
│   │   ├── User.js
│   │   ├── Course.js
│   │   ├── Lecture.js
│   │   ├── Enrollment.js
│   │   ├── Quiz.js
│   │   ├── QuizAttempt.js
│   │   ├── Progress.js
│   │   └── Certificate.js
│   ├── controllers/
│   │   ├── auth.controller.js
│   │   ├── course.controller.js
│   │   ├── lecture.controller.js
│   │   ├── enrollment.controller.js
│   │   ├── quiz.controller.js
│   │   ├── progress.controller.js
│   │   ├── certificate.controller.js
│   │   └── admin.controller.js
│   ├── routes/
│   │   ├── auth.routes.js
│   │   ├── course.routes.js
│   │   ├── lecture.routes.js
│   │   ├── enrollment.routes.js
│   │   ├── quiz.routes.js
│   │   ├── progress.routes.js
│   │   └── admin.routes.js
│   ├── middleware/
│   │   ├── auth.middleware.js      ← JWT verify
│   │   ├── role.middleware.js      ← RBAC
│   │   └── upload.middleware.js    ← Multer + Cloudinary
│   ├── utils/
│   │   ├── generateToken.js
│   │   ├── sendEmail.js
│   │   └── generateCertificate.js
│   ├── .env
│   ├── server.js
│   └── package.json
│
└── client/                         ← Frontend
    ├── public/
    ├── src/
    │   ├── api/
    │   │   └── axios.js            ← Axios instance + interceptors
    │   ├── app/
    │   │   └── store.js            ← Redux store
    │   ├── features/
    │   │   ├── auth/
    │   │   │   ├── authSlice.js
    │   │   │   └── authAPI.js
    │   │   ├── course/
    │   │   │   ├── courseSlice.js
    │   │   │   └── courseAPI.js
    │   │   └── progress/
    │   │       └── progressSlice.js
    │   ├── pages/
    │   │   ├── auth/
    │   │   │   ├── Login.jsx
    │   │   │   ├── Register.jsx
    │   │   │   └── ForgotPassword.jsx
    │   │   ├── student/
    │   │   │   ├── Home.jsx
    │   │   │   ├── CourseCatalog.jsx
    │   │   │   ├── CourseDetail.jsx
    │   │   │   ├── VideoPlayer.jsx
    │   │   │   ├── QuizPage.jsx
    │   │   │   ├── MyLearning.jsx
    │   │   │   └── Certificate.jsx
    │   │   ├── instructor/
    │   │   │   ├── Dashboard.jsx
    │   │   │   ├── CreateCourse.jsx
    │   │   │   ├── EditCourse.jsx
    │   │   │   ├── UploadLecture.jsx
    │   │   │   ├── AddQuiz.jsx
    │   │   │   └── StudentReports.jsx
    │   │   └── admin/
    │   │       ├── Dashboard.jsx
    │   │       ├── ManageUsers.jsx
    │   │       ├── ManageCourses.jsx
    │   │       └── Analytics.jsx
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── CourseCard.jsx
    │   │   ├── VideoPlayer.jsx
    │   │   ├── ProgressBar.jsx
    │   │   ├── QuizCard.jsx
    │   │   ├── ProtectedRoute.jsx
    │   │   └── RoleRoute.jsx
    │   ├── App.jsx
    │   └── main.jsx
    ├── tailwind.config.js
    └── package.json
