import mongoose, { Schema } from "mongoose";

export interface IUserPreferences {
  preferredCategories?: string[];
  preferredLocation?: string;
  maxBudget?: number; // stored in integer paise
  savedEventIds?: mongoose.Types.ObjectId[];
}

export interface IUser {
  name: string;
  email: string;
  passwordHash: string;
  role: "USER" | "ADMIN";
  preferences?: IUserPreferences;
}

const userPreferencesSchema = new Schema<IUserPreferences>(
  {
    preferredCategories: {
      type: [String],
      default: [],
    },
    preferredLocation: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    maxBudget: {
      type: Number,
      min: 0,
      default: undefined,
      validate: {
        validator: (value: number | undefined) =>
          value === undefined || Number.isSafeInteger(value),
        message: "Max budget must be stored as integer paise",
      },
    },
    savedEventIds: {
      type: [{ type: Schema.Types.ObjectId, ref: "Event" }],
      default: [],
    },
  },
  { _id: false }
);

const userSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },

    passwordHash: {
      type: String,
      required: true,
      select: false,
    },

    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },

    preferences: {
      type: userPreferencesSchema,
      default: () => ({}),
    },
  },
  {
    timestamps: true,
  }
);

const User = mongoose.model<IUser>("User", userSchema);

export default User;