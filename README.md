# 🎓 Online Learning Management System

> **Learn. Teach. Grow. 🚀**

A modern, full-stack **Learning Management System (LMS)** built to provide a seamless learning experience for **Students, Instructors, and Administrators**.

From creating courses and uploading lectures to tracking progress, taking quizzes, and earning certificates — everything is managed in one platform.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Visit%20Website-success?style=for-the-badge)](https://online-learning-management-system-6j68.onrender.com/)

---

## 🌐 Live Demo

🚀 **Explore the application here:**

👉 [**Online Learning Management System**](https://online-learning-management-system-6j68.onrender.com/)

> ⚠️ The application is hosted on Render's free tier, so the server may take a few seconds to wake up on the first request.

---

## ✨ Features

### 🔐 Authentication & Security

- 🔑 Secure user authentication using JWT
- 🔒 Password hashing with Bcrypt
- 🛡️ Protected routes
- 👥 Role-Based Access Control
- 🚦 Rate limiting and security middleware
- 🧹 MongoDB sanitization and XSS protection

### 🎓 Student Features

- 📚 Browse available courses
- 📝 Enroll in courses
- ▶️ Watch lectures and video content
- 📊 Track learning progress
- 🧠 Attempt quizzes
- 🏆 Earn certificates
- 🔎 Verify certificates
- 👤 Manage profile

### 👨‍🏫 Instructor Features

- ➕ Create and manage courses
- ✏️ Edit course details
- 🎥 Upload lectures and videos
- 🧠 Create quizzes
- 👨‍🎓 View enrolled students
- 📈 Track student performance

### 🛠️ Admin Features

- 📊 Admin dashboard
- 👥 Manage users
- 📚 Manage courses
- 📈 View platform analytics
- 🔐 Control user roles and permissions

---

## 🧰 Tech Stack

| Category | Technologies |
|----------|-------------|
| 🎨 Frontend | React, Vite, Redux Toolkit |
| 🎨 Styling | Tailwind CSS |
| 🌐 API Requests | Axios |
| ⚙️ Backend | Node.js, Express.js |
| 🗄️ Database | MongoDB, Mongoose |
| 🔐 Authentication | JWT, Bcrypt |
| ☁️ Media Storage | Cloudinary |
| 📁 File Uploads | Multer |
| 🛡️ Security | Helmet, Rate Limiting, MongoDB Sanitization, XSS Protection |

---

## 🏗️ System Architecture

```
                    ┌─────────────────────┐
                    │      👨‍💻 USER        │
                    │ Student / Instructor│
                    │       / Admin       │
                    └──────────┬──────────┘
                               │
                               ▼
                    ┌─────────────────────┐
                    │   ⚛️ React Client   │
                    │ Redux + TailwindCSS │
                    └──────────┬──────────┘
                               │
                          REST API
                               │
                               ▼
                    ┌─────────────────────┐
                    │  🚀 Node.js Server  │
                    │     Express.js      │
                    └──────────┬──────────┘
                               │
                ┌──────────────┼──────────────┐
                ▼              ▼              ▼
        ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
        │   MongoDB   │ │ Cloudinary  │ │ JWT Auth    │
        │  Database   │ │ Media Store │ │  Security   │
        └─────────────┘ └─────────────┘ └─────────────┘
```
## 🏗️ Folder Structure
Online_Learning_Management_System/
│
├── 🖥️ client/                     # Frontend
│   ├── src/
│   │   ├── api/                   # Axios configuration
│   │   ├── app/                   # Redux store
│   │   ├── features/              # Redux slices
│   │   │   ├── auth/
│   │   │   ├── course/
│   │   │   ├── enrollment/
│   │   │   ├── progress/
│   │   │   └── quiz/
│   │   ├── components/            # Reusable UI components
│   │   ├── pages/
│   │   │   ├── auth/
│   │   │   ├── public/
│   │   │   ├── student/
│   │   │   ├── instructor/
│   │   │   └── admin/
│   │   ├── App.jsx
│   │   └── main.jsx
│   │
│   └── package.json
│
├── ⚙️ server/                     # Backend
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── utils/
│   ├── server.js
│   └── package.json
│
└── 📄 README.md
