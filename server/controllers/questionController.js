import mongoose from "mongoose";
import Question from "../models/Question.js";

// ADMIN: Add question
export const createQuestion = async (req, res) => {
  try {
    const { question, options, correctOptionIndex, explanation } = req.body;

    if (!question?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question is required.",
      });
    }

    if (
      !Array.isArray(options) ||
      options.length !== 4 ||
      options.some((option) => typeof option !== "string" || !option.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Exactly four non-empty options are required.",
      });
    }

    if (
      !Number.isInteger(correctOptionIndex) ||
      correctOptionIndex < 0 ||
      correctOptionIndex > 3
    ) {
      return res.status(400).json({
        success: false,
        message: "Correct option index must be between 0 and 3.",
      });
    }

    const newQuestion = await Question.create({
      question: question.trim(),
      options: options.map((option) => option.trim()),
      correctOptionIndex,
      explanation: explanation || "",
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Question created successfully.",
      question: {
        id: newQuestion._id,
        question: newQuestion.question,
        options: newQuestion.options,
      },
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to create question.",
    });
  }
};

// ADMIN: Get all questions with answers
export const getAllQuestions = async (req, res) => {
  try {
    const questions = await Question.find()
      .select("+correctOptionIndex +explanation")
      .sort({ createdAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch questions.",
    });
  }
};

// ADMIN: Update question
export const updateQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const { question, options, correctOptionIndex, explanation } = req.body;

    if (question !== undefined && !question.trim()) {
      return res.status(400).json({
        success: false,
        message: "Question cannot be empty.",
      });
    }

    if (options !== undefined) {
      if (
        !Array.isArray(options) ||
        options.length !== 4 ||
        options.some((option) => typeof option !== "string" || !option.trim())
      ) {
        return res.status(400).json({
          success: false,
          message: "Exactly four non-empty options are required.",
        });
      }
    }

    if (
      correctOptionIndex !== undefined &&
      (!Number.isInteger(correctOptionIndex) ||
        correctOptionIndex < 0 ||
        correctOptionIndex > 3)
    ) {
      return res.status(400).json({
        success: false,
        message: "Correct option index must be between 0 and 3.",
      });
    }

    const questionDoc = await Question.findById(id);

    if (!questionDoc) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    if (question !== undefined) {
      questionDoc.question = question.trim();
    }

    if (options !== undefined) {
      questionDoc.options = options.map((option) => option.trim());
    }

    if (correctOptionIndex !== undefined) {
      questionDoc.correctOptionIndex = correctOptionIndex;
    }

    if (explanation !== undefined) {
      questionDoc.explanation = explanation;
    }

    await questionDoc.save();

    return res.status(200).json({
      success: true,
      message: "Question updated successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to update question.",
    });
  }
};

// ADMIN: Delete question
export const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const question = await Question.findByIdAndDelete(id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Question deleted successfully.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to delete question.",
    });
  }
};

// STUDENT: Get 10 random questions without answers
export const getRandomQuestions = async (req, res) => {
  try {
    const questions = await Question.aggregate([
      { $sample: { size: 10 } },
      {
        $project: {
          _id: 1,
          question: 1,
          options: 1,
        },
      },
    ]);

    if (questions.length < 10) {
      return res.status(400).json({
        success: false,
        message: "At least 10 questions are required to start an exam.",
      });
    }

    return res.status(200).json({
      success: true,
      count: questions.length,
      questions,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch exam questions.",
    });
  }
};
