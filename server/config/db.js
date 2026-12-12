const mongoose = require('mongoose');

const globalCache = globalThis;
if (!globalCache._mongooseCache) {
  globalCache._mongooseCache = { conn: null, promise: null };
}

/**
 * Connect to MongoDB Atlas using a cached connection across serverless invocations.
 */
const connectDB = async () => {
  const cache = globalCache._mongooseCache;
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI environment variable is not defined');
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(process.env.MONGO_URI, {
        serverSelectionTimeoutMS: 10000,
      })
      .then((conn) => {
        console.log(`MongoDB connected: ${conn.connection.host}`);
        return conn;
      })
      .catch((err) => {
        cache.promise = null;
        throw err;
      });
  }

  cache.conn = await cache.promise;
  return cache.conn;
};

module.exports = connectDB;
