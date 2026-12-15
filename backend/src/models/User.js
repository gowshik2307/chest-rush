import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    googleId: {
      type: String,
      unique: true,
      sparse: true,
    },
    email: {
      type: String,
      sparse: true,
    },
    isGuest: {
      type: Boolean,
      default: false,
    },
    username: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 20,
    },
    avatar: {
      type: String,
      default: 'cyber-knight',
    },
    totalGames: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalWins: {
      type: Number,
      default: 0,
      min: 0,
    },
    preferences: {
      masterVolume: { type: Number, default: 0.8, min: 0, max: 1 },
      musicVolume: { type: Number, default: 0.45, min: 0, max: 1 },
      sfxVolume: { type: Number, default: 0.85, min: 0, max: 1 },
      muted: { type: Boolean, default: false },
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export const User = mongoose.models.User || mongoose.model('User', userSchema);
