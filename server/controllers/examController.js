import mongoose from "mongoose";
import Attempt from "../models/Attempt.js";
import Question from "../models/Question.js";

const EXAM_DURATION_SECONDS = 10 * 60;

// Calculate remaining time using server time.
const getRemainingSeconds = (expiresAt) => {
  const expiryTime = new Date(expiresAt).getTime();

  if (Number.isNaN(expiryTime)) return 0;

  return Math.max(0, Math.ceil((expiryTime - Date.now()) / 1000));
};

// Prepare result after submission.
const buildResult = async (attempt) => {
  const questionIds = attempt.questions.map((item) => item.question);

  const questions = await Question.find({
    _id: { $in: questionIds },
  }).select("+correctOptionIndex +explanation");

  const questionMap = new Map(
    questions.map((question) => [question._id.toString(), question]),
  );

  const answers = attempt.questions.map((item) => {
    const questionId = item.question?._id || item.question;
    const question = questionMap.get(questionId.toString());

    if (!question) {
      return {
        questionId,
        question: "Question no longer available",
        options: [],
        selectedOptionIndex: item.selectedOptionIndex,
        correctOptionIndex: null,
        selectedAnswer: null,
        correctAnswer: null,
        isCorrect: false,
        explanation: "",
      };
    }

    const selected = item.selectedOptionIndex;
    const correct = question.correctOptionIndex;

    return {
      questionId: question._id,
      question: question.question,
      options: question.options,
      selectedOptionIndex: selected,
      correctOptionIndex: correct,
      selectedAnswer:
        selected !== null && selected !== undefined
          ? question.options[selected]
          : null,
      correctAnswer: question.options[correct],
      isCorrect: selected === correct,
      explanation: question.explanation,
    };
  });

  return {
    attemptId: attempt._id,
    status: attempt.status,
    score: attempt.score,
    totalQuestions: attempt.questions.length,
    correctCount: attempt.correctCount,
    wrongCount: attempt.wrongCount,
    submittedAt: attempt.submittedAt,
    durationSeconds: attempt.durationSeconds,
    answers,
  };
};

// Wait briefly if another request is finalizing the same attempt.

const getSubmittedAttempt = async (attemptId) => {
  for (let retry = 0; retry < 10; retry++) {
    const attempt = await Attempt.findById(attemptId);

    if (!attempt) {
      throw new Error("Exam attempt not found.");
    }

    if (
      attempt.status === "submitted" &&
      attempt.score !== null &&
      attempt.score !== undefined &&
      attempt.correctCount !== null &&
      attempt.wrongCount !== null
    ) {
      return attempt;
    }

    // Recover an interrupted submission.
    if (attempt.status === "submitted") {
      const questionIds = attempt.questions.map((item) => item.question);

      const questions = await Question.find({
        _id: { $in: questionIds },
      }).select("+correctOptionIndex");

      const questionMap = new Map(
        questions.map((question) => [
          question._id.toString(),
          question.correctOptionIndex,
        ]),
      );

      let correctCount = 0;

      for (const item of attempt.questions) {
        const correctOptionIndex = questionMap.get(item.question.toString());

        if (
          correctOptionIndex !== undefined &&
          item.selectedOptionIndex === correctOptionIndex
        ) {
          correctCount++;
        }
      }

      const wrongCount = attempt.questions.length - correctCount;

      await Attempt.updateOne(
        {
          _id: attempt._id,
          status: "submitted",
        },
        {
          $set: {
            score: correctCount,
            correctCount,
            wrongCount,
          },
        },
      );

      continue;
    }

    await new Promise((resolve) => setTimeout(resolve, 50));
  }

  throw new Error("Exam submission is still being processed. Please retry.");
};


// Submit attempt safely.
// The database status update acts as an atomic submission lock.

const finishAttempt = async (attempt) => {
  if (attempt.status === "submitted") {
    const completedAttempt = await getSubmittedAttempt(attempt._id);

    return {
      alreadySubmitted: true,
      result: await buildResult(completedAttempt),
    };
  }

  const submittedAt = new Date();

  const durationSeconds = Math.min(
    EXAM_DURATION_SECONDS,
    Math.max(
      0,
      Math.floor(
        (submittedAt.getTime() - new Date(attempt.startedAt).getTime()) / 1000,
      ),
    ),
  );

  // Atomic submission lock.
  const lockedAttempt = await Attempt.findOneAndUpdate(
    {
      _id: attempt._id,
      user: attempt.user,
      status: "in-progress",
    },
    {
      $set: {
        status: "submitted",
        submittedAt,
        durationSeconds,
      },
    },
    { new: true },
  );

  if (!lockedAttempt) {
    const completedAttempt = await getSubmittedAttempt(attempt._id);

    return {
      alreadySubmitted: true,
      result: await buildResult(completedAttempt),
    };
  }

  // This also recovers the score if a previous request was interrupted.
  const finalizedAttempt = await getSubmittedAttempt(lockedAttempt._id);

  return {
    alreadySubmitted: false,
    result: await buildResult(finalizedAttempt),
  };
};


// Return safe questions without correct answers.
const getSafeQuestions = (attempt) => {
  return attempt.questions.map((item, index) => {
    const question = item.question;

    return {
      // _id is used by the frontend.
      _id: question?._id || question,
      questionId: question?._id || question,
      question: question?.question || "Question unavailable",
      options: question?.options || [],
      selectedOptionIndex: item.selectedOptionIndex,
      questionNumber: index + 1,
    };
  });
};

// START EXAM
export const startExam = async (req, res) => {
  try {
    let existingAttempt = await Attempt.findOne({
      user: req.user.id,
      status: "in-progress",
    }).populate("questions.question", "question options");

    if (existingAttempt) {
      if (getRemainingSeconds(existingAttempt.expiresAt) === 0) {
        const submission = await finishAttempt(existingAttempt);

        return res.status(200).json({
          success: true,
          message: "Previous exam expired and was submitted.",
          result: submission.result,
        });
      }

      return res.status(200).json({
        success: true,
        message: "Existing exam resumed.",
        attemptId: existingAttempt._id,
        status: existingAttempt.status,
        remainingSeconds: getRemainingSeconds(existingAttempt.expiresAt),
        expiresAt: existingAttempt.expiresAt,
        questions: getSafeQuestions(existingAttempt),
      });
    }

    const randomQuestions = await Question.aggregate([
      { $sample: { size: 10 } },
      { $project: { _id: 1 } },
    ]);

    if (randomQuestions.length < 10) {
      return res.status(400).json({
        success: false,
        message: "At least 10 questions are required.",
      });
    }

    const startedAt = new Date();

    const expiresAt = new Date(
      startedAt.getTime() + EXAM_DURATION_SECONDS * 1000,
    );

    const attempt = await Attempt.create({
      user: req.user.id,
      questions: randomQuestions.map((item) => ({
        question: item._id,
        selectedOptionIndex: null,
      })),
      startedAt,
      expiresAt,
    });

    const populatedAttempt = await Attempt.findById(attempt._id).populate(
      "questions.question",
      "question options",
    );

    return res.status(201).json({
      success: true,
      message: "Exam started successfully.",
      attemptId: attempt._id,
      status: attempt.status,
      remainingSeconds: EXAM_DURATION_SECONDS,
      startedAt,
      expiresAt,
      questions: getSafeQuestions(populatedAttempt),
    });
  } catch (error) {
    // Another simultaneous request may have created the active attempt.
    if (error.code === 11000) {
      try {
        const existingAttempt = await Attempt.findOne({
          user: req.user.id,
          status: "in-progress",
        }).populate("questions.question", "question options");

        if (existingAttempt) {
          const remainingSeconds = getRemainingSeconds(
            existingAttempt.expiresAt,
          );

          if (remainingSeconds > 0) {
            return res.status(200).json({
              success: true,
              message: "Existing exam resumed.",
              attemptId: existingAttempt._id,
              status: existingAttempt.status,
              remainingSeconds,
              expiresAt: existingAttempt.expiresAt,
              questions: getSafeQuestions(existingAttempt),
            });
          }

          const submission = await finishAttempt(existingAttempt);

          return res.status(200).json({
            success: true,
            message: "Previous exam expired and was submitted.",
            result: submission.result,
          });
        }
      } catch (recoveryError) {
        console.error("Exam recovery error:", recoveryError.message);
      }
    }

    console.error("Start exam error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to start exam.",
    });
  }
};

// GET / RESUME EXAM
export const getAttempt = async (req, res) => {
  try {
    const { attemptId } = req.params;

    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attempt ID.",
      });
    }

    const attempt = await Attempt.findOne({
      _id: attemptId,
      user: req.user.id,
    }).populate("questions.question", "question options");

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Exam attempt not found.",
      });
    }

    if (attempt.status === "submitted") {
      const completedAttempt = await getSubmittedAttempt(attempt._id);

      return res.status(200).json({
        success: true,
        message: "Exam already submitted.",
        result: await buildResult(completedAttempt),
      });
    }

    const remainingSeconds = getRemainingSeconds(attempt.expiresAt);

    if (remainingSeconds === 0) {
      const submission = await finishAttempt(attempt);

      return res.status(200).json({
        success: true,
        message: "Time expired. Exam submitted automatically.",
        result: submission.result,
      });
    }

    return res.status(200).json({
      success: true,
      attemptId: attempt._id,
      status: attempt.status,
      remainingSeconds,
      expiresAt: attempt.expiresAt,
      questions: getSafeQuestions(attempt),
    });
  } catch (error) {
    console.error("Get attempt error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch exam attempt.",
    });
  }
};

// SAVE ANSWER
export const saveAnswer = async (req, res) => {
  try {
    const { attemptId } = req.params;
    const { questionId, selectedOptionIndex } = req.body;

    if (
      !mongoose.isValidObjectId(attemptId) ||
      !mongoose.isValidObjectId(questionId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid attempt or question ID.",
      });
    }

    if (
      !Number.isInteger(selectedOptionIndex) ||
      selectedOptionIndex < 0 ||
      selectedOptionIndex > 3
    ) {
      return res.status(400).json({
        success: false,
        message: "Select a valid option.",
      });
    }

    const attempt = await Attempt.findOne({
      _id: attemptId,
      user: req.user.id,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Exam attempt not found.",
      });
    }

    if (attempt.status === "submitted") {
      return res.status(409).json({
        success: false,
        message: "Exam has already been submitted.",
      });
    }

    if (getRemainingSeconds(attempt.expiresAt) === 0) {
      const submission = await finishAttempt(attempt);

      return res.status(200).json({
        success: true,
        message: "Time expired. Exam submitted automatically.",
        result: submission.result,
      });
    }

    const questionExists = attempt.questions.some(
      (item) => item.question.toString() === questionId,
    );

    if (!questionExists) {
      return res.status(400).json({
        success: false,
        message: "Question does not belong to this exam.",
      });
    }

    // Atomic conditions prevent saving after expiry or submission.
    const updatedAttempt = await Attempt.findOneAndUpdate(
      {
        _id: attemptId,
        user: req.user.id,
        status: "in-progress",
        expiresAt: { $gt: new Date() },
        "questions.question": questionId,
      },
      {
        $set: {
          "questions.$.selectedOptionIndex": selectedOptionIndex,
        },
      },
      { new: true },
    );

    if (!updatedAttempt) {
      return res.status(409).json({
        success: false,
        message:
          "Answer could not be saved. Exam may have expired or been submitted.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Answer saved successfully.",
      remainingSeconds: getRemainingSeconds(updatedAttempt.expiresAt),
    });
  } catch (error) {
    console.error("Save answer error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to save answer.",
    });
  }
};

// SUBMIT EXAM
export const submitExam = async (req, res) => {
  try {
    const { attemptId } = req.params;

    if (!mongoose.isValidObjectId(attemptId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid attempt ID.",
      });
    }

    const attempt = await Attempt.findOne({
      _id: attemptId,
      user: req.user.id,
    });

    if (!attempt) {
      return res.status(404).json({
        success: false,
        message: "Exam attempt not found.",
      });
    }

    const submission = await finishAttempt(attempt);

    return res.status(200).json({
      success: true,
      message: submission.alreadySubmitted
        ? "Exam was already submitted."
        : "Exam submitted successfully.",
      result: submission.result,
    });
  } catch (error) {
    console.error("Submit exam error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to submit exam.",
    });
  }
};
