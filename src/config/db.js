const mongoose = require("mongoose");

const MONGODB_URI =
  "mongodb+srv://japan-dental-care:ufA9CABDDZVe5e0V@cluster0.icnwzoy.mongodb.net/japan-dental-care?retryWrites=true&w=majority";

let connectionPromise = null;

const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose
      .connect(MONGODB_URI, {
        serverSelectionTimeoutMS: 10000,
        maxPoolSize: 10,
      })
      .catch((error) => {
        connectionPromise = null;
        throw error;
      });
  }

  try {
    await connectionPromise;
    console.log("MongoDB Connected Successfully!");
    return mongoose.connection;
  } catch (error) {
    connectionPromise = null;
    throw error;
  }
};

module.exports = connectDB;
