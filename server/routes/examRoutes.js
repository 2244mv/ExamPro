import express from "express";

import {
  startExam,
  getAttempt,
  saveAnswer,
  submitExam,
} from "../controllers/examController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.post("/start", protect, startExam);

router.get("/:attemptId", protect, getAttempt);

router.patch("/:attemptId/answer", protect, saveAnswer);

router.post("/:attemptId/submit", protect, submitExam);

export default router;
