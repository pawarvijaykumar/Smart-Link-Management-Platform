import mongoose from "mongoose";

export const DEFAULT_APPEARANCE = {
  themeMode: "light",
  background: "cream",
  accent: "brown",
  density: "comfortable",
  sidebarDefault: "expanded",
};

export const ALLOWED_APPEARANCE_VALUES = {
  themeMode: ["light", "dark", "system"],
  background: ["cream", "paper", "sand", "stone", "espresso", "charcoal"],
  accent: ["brown", "terracotta", "olive", "forest", "amber", "slate-blue"],
  density: ["comfortable", "compact"],
  sidebarDefault: ["expanded", "collapsed"],
};

export function normalizeUserAppearance(raw) {
  if (!raw || typeof raw !== "object") {
    return { ...DEFAULT_APPEARANCE };
  }
  const themeMode = ALLOWED_APPEARANCE_VALUES.themeMode.includes(raw.themeMode || raw.theme)
    ? (raw.themeMode || raw.theme)
    : DEFAULT_APPEARANCE.themeMode;

  const rawBg = raw.background || raw.preset || raw.bg;
  const background = ALLOWED_APPEARANCE_VALUES.background.includes(rawBg)
    ? rawBg
    : (themeMode === "dark" ? "espresso" : "cream");

  const accent = ALLOWED_APPEARANCE_VALUES.accent.includes(raw.accent)
    ? raw.accent
    : DEFAULT_APPEARANCE.accent;

  const density = ALLOWED_APPEARANCE_VALUES.density.includes(raw.density)
    ? raw.density
    : DEFAULT_APPEARANCE.density;

  const sidebarDefault = ALLOWED_APPEARANCE_VALUES.sidebarDefault.includes(raw.sidebarDefault || raw.sidebar)
    ? (raw.sidebarDefault || raw.sidebar)
    : DEFAULT_APPEARANCE.sidebarDefault;

  return { themeMode, background, accent, density, sidebarDefault };
}

const appearanceSchema = new mongoose.Schema(
  {
    themeMode: {
      type: String,
      enum: ALLOWED_APPEARANCE_VALUES.themeMode,
      default: "light",
    },
    background: {
      type: String,
      enum: ALLOWED_APPEARANCE_VALUES.background,
      default: "cream",
    },
    accent: {
      type: String,
      enum: ALLOWED_APPEARANCE_VALUES.accent,
      default: "brown",
    },
    density: {
      type: String,
      enum: ALLOWED_APPEARANCE_VALUES.density,
      default: "comfortable",
    },
    sidebarDefault: {
      type: String,
      enum: ALLOWED_APPEARANCE_VALUES.sidebarDefault,
      default: "expanded",
    },
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
    },

    firstName: {
      type: String,
      default: "",
      trim: true,
    },

    lastName: {
      type: String,
      default: "",
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
    },

    password: {
      type: String,
      required: true,
    },

    appearance: {
      type: appearanceSchema,
      default: () => ({
        themeMode: "light",
        background: "cream",
        accent: "brown",
        density: "comfortable",
        sidebarDefault: "expanded",
      }),
    },

    resetPasswordToken: {
      type: String,
      default: null,
      index: true,
    },
    resetPasswordExpires: {
      type: Date,
      default: null,
    },

    refreshTokens: [
      {
        tokenHash: {
          type: String,
          required: true,
        },
        expiresAt: {
          type: Date,
          required: true,
        },
        createdAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
    clerkId: {
      type: String,
      unique: true,
      sparse: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model("User", userSchema);

export { User };