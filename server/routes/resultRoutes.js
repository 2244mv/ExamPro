import express from "express";

import {
  getResult,
  getAttemptHistory,
} from "../controllers/resultController.js";

import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Get authenticated student's exam history
router.get("/history", protect, getAttemptHistory);

// Get an individual exam result
router.get("/:attemptId", protect, getResult);

export default router;
