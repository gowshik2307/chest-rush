import mongoose from 'mongoose';

const gameRoomSchema = new mongoose.Schema(
  {
    roomCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      index: true,
    },
    hostId: {
      type: String,
      required: true,
    },
    players: [
      {
        id: String,
        userId: String,
        username: String,
        avatar: String,
        isBot: Boolean,
        ready: Boolean,
      },
    ],
    gameStatus: {
      type: String,
      enum: ['lobby', 'playing', 'finished'],
      default: 'lobby',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { versionKey: false }
);

export const GameRoom = mongoose.models.GameRoom || mongoose.model('GameRoom', gameRoomSchema);
