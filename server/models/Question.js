import mongoose from "mongoose";

const questionSchema = new mongoose.Schema(
  {
    question: {
      type: String,
      required: true,
      trim: true,
    },

    options: {
      type: [String],
      required: true,
      validate: {
        validator: (options) =>
          Array.isArray(options) &&
          options.length === 4 &&
          options.every((option) => option.trim().length > 0),
        message: "Exactly four non-empty options are required.",
      },
    },

    correctOptionIndex: {
      type: Number,
      required: true,
      min: 0,
      max: 3,
      select: false,
    },

    explanation: {
      type: String,
      default: "",
      select: false,
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
  },
  { timestamps: true },
);

const Question = mongoose.model("Question", questionSchema);

export default Question;
