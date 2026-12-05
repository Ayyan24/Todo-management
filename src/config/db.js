const mongoose = require('mongoose');
const env = require('./env');

let cached = global.__mongooseCache;
if (!cached) {
  cached = { conn: null, promise: null };
  global.__mongooseCache = cached;
}

const connectDB = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(env.mongoUri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

module.exports = connectDB;
