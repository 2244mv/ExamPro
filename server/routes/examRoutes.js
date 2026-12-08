import express from "express";

import {
  startExam,
  getAttempt,
  saveAnswer,
  submitExam,
} from "../controllers/examController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Start a new exam or resume an existing attempt
router.post("/start", protect, startExam);

// Get exam attempt details
router.get("/:attemptId", protect, getAttempt);

// Save or update an answer
router.patch("/:attemptId/answer", protect, saveAnswer);

// Submit exam
router.post("/:attemptId/submit", protect, submitExam);

export default router;
