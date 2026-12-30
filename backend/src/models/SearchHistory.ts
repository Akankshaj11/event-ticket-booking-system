import mongoose, { Schema } from "mongoose";

export interface ISearchHistory {
  userId: mongoose.Types.ObjectId;
  query: string;
  category?: string;
  venue?: string;
  maxPrice?: number; // stored in integer paise
  queryEmbedding?: number[];
  createdAt?: Date;
}

const searchHistorySchema = new Schema<ISearchHistory>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true,
    },
    query: {
      type: String,
      required: true,
      trim: true,
      maxlength: 500,
    },
    category: {
      type: String,
      trim: true,
      maxlength: 100,
      default: undefined,
    },
    venue: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    maxPrice: {
      type: Number,
      min: 0,
      default: undefined,
    },
    queryEmbedding: {
      type: [Number],
      default: undefined,
      select: false,
    },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

searchHistorySchema.index({ userId: 1, createdAt: -1 });

const SearchHistory = mongoose.model<ISearchHistory>(
  "SearchHistory",
  searchHistorySchema
);

export default SearchHistory;
