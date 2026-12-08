import mongoose from "mongoose";
import Attempt from "../models/Attempt.js";
import Question from "../models/Question.js";

// GET INDIVIDUAL RESULT
export const getResult = async (req, res) => {
  try {
    const { attemptId } = req.params;

    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attempt ID.",
      });
    }

    // Only the owner can access this attempt.
    const attempt = await Attempt.findOne({
      _id: attemptId,
      user: req.user.id,
    }).lean();

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Exam attempt not found.",
      });
    }

    if (attempt.status !== "submitted") {
      return res.status(403).json({
        success: false,
        message: "Result is available only after exam submission.",
      });
    }

    // Prevent returning an incomplete result.
    if (
      attempt.score === null ||
      attempt.correctCount === null ||
      attempt.wrongCount === null
    ) {
      return res.status(409).json({
        success: false,
        message: "Result is still being processed. Please try again.",
      });
    }

    const questionIds = attempt.questions.map((item) => item.question);

    const questions = await Question.find({
      _id: { $in: questionIds },
    })
      .select("+correctOptionIndex +explanation")
      .lean();

    const questionMap = new Map(
      questions.map((question) => [question._id.toString(), question]),
    );

    const answers = attempt.questions.map((item, index) => {
      const question = questionMap.get(item.question.toString());

      if (!question) {
        return {
          questionNumber: index + 1,
          questionId: item.question,
          unavailable: true,
        };
      }

      const selectedOptionIndex = item.selectedOptionIndex;
      const correctOptionIndex = question.correctOptionIndex;

      return {
        questionNumber: index + 1,
        questionId: question._id,
        question: question.question,
        options: question.options,
        selectedOptionIndex,
        correctOptionIndex,

        selectedAnswer:
          selectedOptionIndex === null
            ? null
            : (question.options[selectedOptionIndex] ?? null),

        correctAnswer: question.options[correctOptionIndex] ?? null,

        isCorrect:
          selectedOptionIndex !== null &&
          selectedOptionIndex === correctOptionIndex,

        explanation: question.explanation,
      };
    });

    return res.status(200).json({
      success: true,
      result: {
        attemptId: attempt._id,
        status: attempt.status,
        totalQuestions: attempt.questions.length,
        score: attempt.score,
        correctCount: attempt.correctCount,
        wrongCount: attempt.wrongCount,
        submittedAt: attempt.submittedAt,
        startedAt: attempt.startedAt,
        durationSeconds: attempt.durationSeconds,
        answers,
      },
    });
  } catch (error) {
    console.error("Get result error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch result.",
    });
  }
};

// GET STUDENT EXAM HISTORY
export const getAttemptHistory = async (req, res) => {
  try {
    const requestedPage = Number(req.query.page ?? 1);
    const requestedLimit = Number(req.query.limit ?? 10);

    if (
      !Number.isInteger(requestedPage) ||
      requestedPage < 1 ||
      !Number.isInteger(requestedLimit) ||
      requestedLimit < 1
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid pagination parameters.",
      });
    }

    const page = requestedPage;
    const limit = Math.min(requestedLimit, 50);
    const skip = (page - 1) * limit;

    const filter = {
      user: req.user.id,
      status: "submitted",
    };

    const [attempts, totalAttempts] = await Promise.all([
      Attempt.find(filter)
        .select(
          "status startedAt submittedAt score correctCount wrongCount durationSeconds questions",
        )
        .sort({ submittedAt: -1, _id: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Attempt.countDocuments(filter),
    ]);

    const history = attempts.map((attempt) => ({
      attemptId: attempt._id,
      status: attempt.status,
      totalQuestions: attempt.questions.length,
      score: attempt.score,
      correctCount: attempt.correctCount,
      wrongCount: attempt.wrongCount,
      startedAt: attempt.startedAt,
      submittedAt: attempt.submittedAt,
      durationSeconds: attempt.durationSeconds,
    }));

    return res.status(200).json({
      success: true,
      totalAttempts,
      currentPage: page,
      totalPages: Math.ceil(totalAttempts / limit),
      history,
    });
  } catch (error) {
    console.error("Attempt history error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch exam history.",
    });
  }
};
