import mongoose from "mongoose";

const attemptSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    questions: [
      {
        question: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Question",
          required: true,
        },

        selectedOptionIndex: {
          type: Number,
          default: null,
          min: 0,
          max: 3,
        },
      },
    ],

    status: {
      type: String,
      enum: ["in-progress", "submitted"],
      default: "in-progress",
    },

    startedAt: {
      type: Date,
      required: true,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    submittedAt: {
      type: Date,
      default: null,
    },

    score: {
      type: Number,
      default: null,
    },

    correctCount: {
      type: Number,
      default: null,
    },

    wrongCount: {
      type: Number,
      default: null,
    },

    durationSeconds: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true },
);

// Allow only one active exam attempt per student.
attemptSchema.index(
  { user: 1 },
  {
    unique: true,
    partialFilterExpression: {
      status: "in-progress",
    },
  }
);

const Attempt = mongoose.model("Attempt", attemptSchema);

export default Attempt;
