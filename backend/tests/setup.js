const mongoose = require('mongoose');

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  const uri = process.env.MONGO_URI_TEST || 'mongodb://localhost:27017/taskflow_test';
  await mongoose.connect(uri);
}

async function disconnectDB() {
  await mongoose.connection.close();
}

async function clearCollections() {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
}

module.exports = { connectDB, disconnectDB, clearCollections };