import mongoose from "mongoose";
import Question from "../models/Question.js";
import Attempt from "../models/Attempt.js";

const validateQuestionData = ({
  question,
  options,
  correctOptionIndex,
  explanation,
}) => {
  if (
    typeof question !== "string" ||
    !question.trim() ||
    question.trim().length > 1000
  ) {
    return "Question is required and must be under 1000 characters.";
  }

  if (
    !Array.isArray(options) ||
    options.length !== 4 ||
    options.some(
      (option) =>
        typeof option !== "string" ||
        !option.trim() ||
        option.trim().length > 300,
    )
  ) {
    return "Exactly four non-empty options are required. Each option must be under 300 characters.";
  }

  if (
    !Number.isInteger(correctOptionIndex) ||
    correctOptionIndex < 0 ||
    correctOptionIndex > 3
  ) {
    return "Correct option index must be between 0 and 3.";
  }

  if (
    explanation !== undefined &&
    (typeof explanation !== "string" || explanation.length > 1000)
  ) {
    return "Explanation must be text under 1000 characters.";
  }

  return null;
};

// Check whether a question is used in any exam attempt.
const isQuestionUsed = async (questionId) => {
  return Attempt.exists({
    "questions.question": questionId,
  });
};

// ADMIN: Add question
export const createQuestion = async (req, res) => {
  try {
    const { question, options, correctOptionIndex, explanation } = req.body;

    const validationError = validateQuestionData({
      question,
      options,
      correctOptionIndex,
      explanation,
    });

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    const newQuestion = await Question.create({
      question: question.trim(),
      options: options.map((option) => option.trim()),
      correctOptionIndex,
      explanation: explanation?.trim() || "",
      createdBy: req.user.id,
    });

    return res.status(201).json({
      success: true,
      message: "Question created successfully.",
      question: {
        _id: newQuestion._id,
        question: newQuestion.question,
        options: newQuestion.options,
        correctOptionIndex: newQuestion.correctOptionIndex,
        explanation: newQuestion.explanation,
      },
    });
  } catch (error) {
    console.error("Create question error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to create question.",
    });
  }
};

// ADMIN: Get all questions with correct answers.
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
    console.error("Get questions error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch questions.",
    });
  }
};

// ADMIN: Update question.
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

    const questionDoc = await Question.findById(id);

    if (!questionDoc) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Preserve historical exam results.
    const alreadyUsed = await isQuestionUsed(id);

    if (alreadyUsed) {
      return res.status(409).json({
        success: false,
        message:
          "This question is already used in an exam attempt and cannot be edited. Create a new question instead.",
      });
    }

    const updatedData = {
      question: question !== undefined ? question : questionDoc.question,
      options: options !== undefined ? options : questionDoc.options,
      correctOptionIndex:
        correctOptionIndex !== undefined
          ? correctOptionIndex
          : questionDoc.correctOptionIndex,
      explanation:
        explanation !== undefined ? explanation : questionDoc.explanation,
    };

    const validationError = validateQuestionData(updatedData);

    if (validationError) {
      return res.status(400).json({
        success: false,
        message: validationError,
      });
    }

    questionDoc.question = updatedData.question.trim();
    questionDoc.options = updatedData.options.map((option) => option.trim());
    questionDoc.correctOptionIndex = updatedData.correctOptionIndex;
    questionDoc.explanation = updatedData.explanation.trim();

    await questionDoc.save();

    return res.status(200).json({
      success: true,
      message: "Question updated successfully.",
    });
  } catch (error) {
    console.error("Update question error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to update question.",
    });
  }
};

// ADMIN: Delete question.
export const deleteQuestion = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid question ID.",
      });
    }

    const question = await Question.findById(id);

    if (!question) {
      return res.status(404).json({
        success: false,
        message: "Question not found.",
      });
    }

    // Do not delete questions referenced by exam attempts.
    const alreadyUsed = await isQuestionUsed(id);

    if (alreadyUsed) {
      return res.status(409).json({
        success: false,
        message:
          "This question is already used in an exam attempt and cannot be deleted because it may affect historical results.",
      });
    }

    await Question.deleteOne({ _id: id });

    return res.status(200).json({
      success: true,
      message: "Question deleted successfully.",
    });
  } catch (error) {
    console.error("Delete question error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete question.",
    });
  }
};

// STUDENT: Get 10 random questions without answers.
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
    console.error("Get random questions error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch exam questions.",
    });
  }
};
