import express from "express";

import {
  createQuestion,
  getAllQuestions,
  updateQuestion,
  deleteQuestion,
  getRandomQuestions,
} from "../controllers/questionController.js";

import { protect, adminOnly } from "../middleware/authMiddleware.js";

const router = express.Router();

// Authenticated student route
router.get("/random", protect, getRandomQuestions);

// Admin-only routes
router.post("/", protect, adminOnly, createQuestion);
router.get("/", protect, adminOnly, getAllQuestions);
router.put("/:id", protect, adminOnly, updateQuestion);
router.delete("/:id", protect, adminOnly, deleteQuestion);

export default router;
