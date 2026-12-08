# ExamPro – Online Examination System

ExamPro is a MERN Stack-based online examination application where students can attempt timed multiple-choice tests, view their results, and track their previous attempts. Admins can manage the question bank.

## Live Demo

- Frontend: https://exampro-ws39.onrender.com
- Backend API: https://exampro-backend-kr7u.onrender.com/

## Features

### Student Features
- Student registration and login
- Secure authentication using JWT and bcrypt
- Start or resume an examination
- 10 multiple-choice questions per exam
- One question displayed at a time
- Next and Previous navigation
- Answered and unanswered question tracking
- 10-minute countdown timer
- Automatic submission when time expires
- View scores, correct answers, and wrong answers
- View previous exam attempts and results

### Admin Features
- Secure admin login
- Add new questions
- View all questions
- Edit questions
- Delete questions
- Each question contains four options and one correct answer

## Tech Stack

### Frontend
- React.js
- Vite
- React Router DOM
- Axios
- Lucide React
- CSS

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JWT Authentication
- bcryptjs

## Project Structure

```text
ExamPro/
├── client/
│   ├── src/
│   ├── public/
│   ├── package.json
│   └── .env
│
├── server/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   ├── models/
│   ├── routes/
│   ├── scripts/
│   ├── server.js
│   ├── package.json
│   └── .env
│
└── README.md
```

## Installation and Setup

### 1. Clone the Repository

```bash
git clone https://github.com/2244mv/ExamPro.git
cd ExamPro
```

### 2. Backend Setup

```bash
cd server
npm install
```

Create a `.env` file inside the `server` folder:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_long_random_secret
JWT_EXPIRES_IN=1d

ADMIN_NAME=ExamPro Admin
ADMIN_EMAIL=your_admin_email
ADMIN_PASSWORD=your_strong_admin_password
```

### 3. Create Admin Account

Run this command from the `server` folder:

```bash
node scripts/createAdmin.js
```

### 4. Seed Sample Questions

To add the 10 sample MCQs to your MongoDB database, run:

```bash
node scripts/seedQuestions.js
```

### 5. Start Backend Server

Development mode:

```bash
npm run dev
```

Production mode:

```bash
npm start
```

### 6. Frontend Setup

Open another terminal in the project root:

```bash
cd client
npm install
```

Create a `.env` file inside the `client` folder:

```env
VITE_API_URL=http://localhost:5000/api
```

Start the frontend:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## Authentication and Security

- Passwords are hashed using bcryptjs.
- JWT is used for authentication.
- Role-based authorization protects admin routes.
- Correct answers are not exposed during an active exam.
- Exam submission is handled on the backend.
- Students can access only their own attempts and results.
- Duplicate exam submissions are prevented.

## Exam Rules

- Each examination contains 10 questions.
- Each examination has a 10-minute time limit.
- Students can navigate between questions.
- Answers are saved to the database.
- The exam automatically submits after the time limit.
- Submitted attempts cannot be submitted again.

## Demo Accounts

The application supports separate Student and Admin roles.

### Admin Access
1. Open the live application.
2. Select Admin / Recruiter on the login page.
3. Use the admin credentials provided separately for evaluation.
4. Admin can add, view, edit, and delete examination questions.

### Student Access
1. Open the live application.
2. Register a new student account.
3. Login with the registered credentials.
4. Start the examination and attempt the MCQs.
5. View results and previous exam attempts.

Note: Admin credentials will be shared separately with the evaluator for security reasons.

Security Note: Never commit passwords, MongoDB connection strings, or JWT secrets to GitHub.

## Author

Developed as a MERN Stack Internship Assignment.

GitHub: https://github.com/2244mv/ExamPro