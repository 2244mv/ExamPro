import express from "express";

import {
  getResult,
  getAttemptHistory,
} from "../controllers/resultController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get student's previous attempts
router.get("/history", protect, getAttemptHistory);

// Get individual exam result
router.get("/:attemptId", protect, getResult);

export default router;
