import mongoose from 'mongoose';

const matchHistorySchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    players: [
      {
        userId: String,
        username: String,
        avatar: String,
        isBot: Boolean,
        finalPosition: Number,
        eliminations: Number,
        damageDealt: Number,
      },
    ],
    winner: {
      userId: String,
      username: String,
      avatar: String,
      isBot: Boolean,
    },
    duration: {
      type: Number, // seconds
      default: 0,
    },
    gameMode: {
      type: String,
      enum: ['friends', 'bots', 'offline'],
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export const MatchHistory = mongoose.models.MatchHistory || mongoose.model('MatchHistory', matchHistorySchema);
