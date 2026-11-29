import mongoose from "mongoose";

const connectDB = async () => {
  const remoteUri = process.env.MONGO_URI;
  const localUri = process.env.LOCAL_MONGO_URI || "mongodb://127.0.0.1:27017/smartlink";
  const isProduction = process.env.NODE_ENV === "production";

  if (remoteUri) {
    try {
      console.log("Connecting to primary MongoDB (Atlas)...");
      await mongoose.connect(remoteUri, { serverSelectionTimeoutMS: 4000 });
      console.log("MongoDB connected successfully to primary database (Atlas).");
      return;
    } catch (error) {
      if (isProduction) {
        console.error(
          `[FATAL] Primary MongoDB (Atlas) connection failed in production: ${error.message}`
        );
        console.error(
          "[FATAL] Exiting process: fallback to local database is prohibited in production environment."
        );
        process.exit(1);
      } else {
        console.warn(
          `[WARNING] Primary MongoDB (Atlas) connection failed (${error.message}). Falling back to local MongoDB...`
        );
      }
    }
  } else if (isProduction) {
    console.error(
      "[FATAL] MONGO_URI is not defined in production environment. Exiting..."
    );
    process.exit(1);
  }

  // Fallback to local database (Development only)
  try {
    console.warn(`[WARNING] Active database: local MongoDB (${localUri})`);
    await mongoose.connect(localUri, { serverSelectionTimeoutMS: 4000 });
    console.log(`MongoDB connected successfully to local database (${localUri})`);
  } catch (localError) {
    console.error("Local MongoDB connection also failed:", localError.message);
    process.exit(1);
  }
};

export default connectDB;