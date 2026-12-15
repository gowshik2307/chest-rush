import mongoose from 'mongoose';
import { env } from './env.js';

let connected = false;

export async function connectDB() {
  if (!env.MONGODB_URI) {
    console.warn('[DB] MONGODB_URI is not set. Running without persistent MongoDB storage (guest/in-memory mode).');
    connected = false;
    return false;
  }

  try {
    mongoose.set('strictQuery', true);
    await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 5000,
    });
    connected = true;
    console.log('[DB] Connected to MongoDB successfully.');
    return true;
  } catch (err) {
    connected = false;
    console.error('[DB] MongoDB connection failed:', err.message);
    return false;
  }
}

export function isDbConnected() {
  return connected && mongoose.connection.readyState === 1;
}
