import mongoose from "mongoose";

export const ALLOWED_CATEGORIES = ["bug", "idea", "question", "praise"];
export const ALLOWED_STATUSES = ["new", "reviewing", "planned", "done"];

const feedbackSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    category: {
      type: String,
      required: true,
      enum: ALLOWED_CATEGORIES,
      index: true,
    },

    rating: {
      type: Number,
      min: 1,
      max: 5,
      default: null,
    },

    message: {
      type: String,
      required: true,
      maxlength: 2000,
      trim: true,
    },

    page: {
      type: String,
      required: true,
      maxlength: 500,
      trim: true,
    },

    appVersion: {
      type: String,
      default: null,
      maxlength: 50,
      trim: true,
    },

    contactEmail: {
      type: String,
      default: null,
      maxlength: 254,
      trim: true,
    },

    status: {
      type: String,
      enum: ALLOWED_STATUSES,
      default: "new",
      index: true,
    },

    adminReply: {
      type: String,
      default: null,
      maxlength: 1000,
      trim: true,
    },

    repliedAt: {
      type: Date,
      default: null,
    },

    repliedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    userSeenReply: {
      type: Boolean,
      default: true,
      index: true,
    },

    createdAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

feedbackSchema.index({ createdAt: -1 });

const Feedback = mongoose.model("Feedback", feedbackSchema);

export default Feedback;
export { Feedback };
