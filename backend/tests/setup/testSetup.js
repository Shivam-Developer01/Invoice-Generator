import { beforeAll, afterAll, beforeEach } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer;

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.JWT_SECRET = "test_jwt_secret_key_123456789";
  process.env.JWT_EXPIRES_IN = "1d";

  const testUri = process.env.MONGODB_TEST_URI || process.env.MONGODB_URI;

  try {
    mongoServer = await MongoMemoryServer.create();
    const uri = mongoServer.getUri();
    await mongoose.connect(uri);
  } catch (err) {
    // If in-memory download times out or fails, fallback to configured test database URI or local DB
    const fallbackUri = testUri || "mongodb://127.0.0.1:27017/invoice_generator_test";
    await mongoose.connect(fallbackUri);
  }
}, 120000);

beforeEach(async () => {
  if (mongoose.connection.readyState === 1) {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      // Don't erase indexes
      await collections[key].deleteMany({});
    }
  }
});

afterAll(async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
});
