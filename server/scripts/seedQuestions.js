import dns from "node:dns";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Question from "../models/Question.js";
import User from "../models/User.js";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

dotenv.config();

const questions = [
  {
    question: "What does HTML stand for?",
    options: [
      "Hyper Text Markup Language",
      "High Text Machine Language",
      "Hyperlinks and Text Markup Language",
      "Home Tool Markup Language",
    ],
    correctOptionIndex: 0,
    explanation: "HTML stands for Hyper Text Markup Language.",
  },
  {
    question: "Which language is used to style web pages?",
    options: ["JavaScript", "Python", "CSS", "Java"],
    correctOptionIndex: 2,
    explanation: "CSS is used to style and design web pages.",
  },
  {
    question: "Which of the following is a JavaScript framework/library?",
    options: ["React", "MongoDB", "Express", "MySQL"],
    correctOptionIndex: 0,
    explanation: "React is a JavaScript library for building user interfaces.",
  },
  {
    question: "What does CSS stand for?",
    options: [
      "Computer Style Sheets",
      "Cascading Style Sheets",
      "Creative Style System",
      "Colorful Style Sheets",
    ],
    correctOptionIndex: 1,
    explanation: "CSS stands for Cascading Style Sheets.",
  },
  {
    question:
      "Which method is used to convert JSON text into a JavaScript object?",
    options: [
      "JSON.stringify()",
      "JSON.parse()",
      "JSON.convert()",
      "JSON.object()",
    ],
    correctOptionIndex: 1,
    explanation: "JSON.parse() converts JSON text into a JavaScript value.",
  },
  {
    question: "Which database is commonly used with the MERN stack?",
    options: ["MySQL", "MongoDB", "PostgreSQL", "Oracle"],
    correctOptionIndex: 1,
    explanation: "MongoDB is the database used in the MERN stack.",
  },
  {
    question: "What does API stand for?",
    options: [
      "Application Programming Interface",
      "Advanced Programming Internet",
      "Application Process Integration",
      "Automated Program Instruction",
    ],
    correctOptionIndex: 0,
    explanation: "API stands for Application Programming Interface.",
  },
  {
    question: "Which HTTP method is generally used to retrieve data?",
    options: ["POST", "DELETE", "GET", "PATCH"],
    correctOptionIndex: 2,
    explanation: "GET requests are generally used to retrieve resources.",
  },
  {
    question: "Which Node.js framework is used in the MERN stack?",
    options: ["Django", "Express.js", "Laravel", "Spring Boot"],
    correctOptionIndex: 1,
    explanation: "Express.js is the backend framework used in MERN.",
  },
  {
    question: "What is the purpose of JWT?",
    options: [
      "Styling web pages",
      "Database storage",
      "Token-based authentication",
      "Image editing",
    ],
    correctOptionIndex: 2,
    explanation:
      "JWT is commonly used for securely transmitting authentication claims.",
  },
];

const seedQuestions = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing from server/.env");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected.");

    const admin = await User.findOne({ role: "admin" });

    let addedCount = 0;
    let skippedCount = 0;

    for (const questionData of questions) {
      const existingQuestion = await Question.findOne({
        question: questionData.question,
      });

      if (existingQuestion) {
        skippedCount++;
        continue;
      }

      await Question.create({
        ...questionData,
        createdBy: admin?._id,
      });

      addedCount++;
    }

    console.log("Question seeding completed.");
    console.log(`Questions added: ${addedCount}`);
    console.log(`Questions skipped: ${skippedCount}`);
    console.log(`Total sample questions: ${questions.length}`);
  } catch (error) {
    console.error("Question seeding failed:", error.message);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedQuestions();
