import mongoose from 'mongoose';

let isConnected = false;

export const connectDB = async () => {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.log('\x1b[33m%s\x1b[0m', '⚠️  No MONGODB_URI found in .env. Falling back to resilient Local JSON File Database mode.');
    isConnected = false;
    return false;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000, // Timeout fast if cannot connect
    });
    isConnected = true;
    console.log('\x1b[32m%s\x1b[0m', '✅ Connected to MongoDB Atlas/Local Server.');
    return true;
  } catch (error) {
    console.log('\x1b[31m%s\x1b[0m', `❌ MongoDB connection failure: ${error.message}`);
    console.log('\x1b[33m%s\x1b[0m', '⚠️  Falling back to resilient Local JSON File Database mode.');
    isConnected = false;
    return false;
  }
};

export const getDBStatus = () => isConnected;
export const setDBStatus = (status) => { isConnected = status; };
