import mongoose from 'mongoose';

export async function connectDB(mongoUri) {
  mongoose.set('strictQuery', true);
  const connection = await mongoose.connect(mongoUri);
  return connection;
}

export async function disconnectDB() {
  await mongoose.disconnect();
}
