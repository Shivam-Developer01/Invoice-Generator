import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import mongoose from "mongoose";
import sharp from "sharp";

import Company from "../src/models/company.model.js";
import { uploadToGridFS } from "../src/utils/gridfs.js";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("Error: MONGODB_URI environment variable is required.");
  process.exit(1);
}

const migrateLogos = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB successfully.\n");

    const companiesToMigrate = await Company.find({
      $or: [{ logoFileId: null }, { logoFileId: { $exists: false } }],
      logoUrl: { $exists: true, $ne: "" },
    });

    console.log(`Found ${companiesToMigrate.length} companies with legacy logos requiring migration.\n`);

    let successCount = 0;
    let failCount = 0;

    for (const company of companiesToMigrate) {
      console.log(`Processing Company: "${company.companyName}" (ID: ${company._id})...`);

      try {
        let rawBuffer = null;
        let mimeType = "image/png";

        if (company.logoUrl.startsWith("data:image/")) {
          const match = company.logoUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
          if (match) {
            mimeType = match[1] || "image/png";
            rawBuffer = Buffer.from(match[2], "base64");
          }
        } else if (
          company.logoUrl.startsWith("http://") ||
          company.logoUrl.startsWith("https://")
        ) {
          const response = await fetch(company.logoUrl);
          if (response.ok) {
            const arrayBuffer = await response.arrayBuffer();
            rawBuffer = Buffer.from(arrayBuffer);
          }
        } else {
          const localPath = path.join(
            process.cwd(),
            company.logoUrl.replace(/^\/+/, ""),
          );
          if (fs.existsSync(localPath)) {
            rawBuffer = fs.readFileSync(localPath);
          }
        }

        if (!rawBuffer || rawBuffer.length === 0) {
          console.warn(`  ⚠️ Could not read logo content for "${company.companyName}". Skipping.`);
          failCount++;
          continue;
        }

        const processedBuffer = await sharp(rawBuffer)
          .resize(400, 400, { fit: "inside", withoutEnlargement: true })
          .png({ quality: 80, compressionLevel: 8 })
          .toBuffer();

        const gridFSFileId = await uploadToGridFS(
          processedBuffer,
          `${company.companyName.toLowerCase().replace(/[^a-z0-9]/g, "_")}_logo.png`,
          "image/png",
        );

        company.logoFileId = gridFSFileId;
        await company.save();

        console.log(`  ✅ Successfully migrated logo to GridFS file ID: ${gridFSFileId}`);
        successCount++;
      } catch (err) {
        console.error(`  ❌ Failed to migrate logo for "${company.companyName}":`, err.message);
        failCount++;
      }
    }

    console.log("\n=========================================");
    console.log("Migration Summary:");
    console.log(`  Total Evaluated: ${companiesToMigrate.length}`);
    console.log(`  Successfully Migrated: ${successCount}`);
    console.log(`  Failed / Skipped: ${failCount}`);
    console.log("=========================================\n");
  } catch (error) {
    console.error("\nMigration Error:", error.message);
    if (error.name === "MongoNetworkTimeoutError" || error.message.includes("timed out")) {
      console.error("\n💡 DIAGNOSTIC TIP: MongoDB connection timed out.");
      console.error("1. MongoDB Atlas Network Access: Make sure your current IP address (or 0.0.0.0/0) is whitelisted in MongoDB Atlas under 'Network Access'.");
      console.error("2. Firewall / VPN: Ensure outbound connections on port 27017 are not blocked.");
      console.error("3. Local MongoDB: If using local MongoDB, update MONGODB_URI in backend/.env to: mongodb://127.0.0.1:27017/invoice_generator_app\n");
    }
  } finally {
    await mongoose.disconnect();
    console.log("Disconnected from MongoDB.");
    process.exit(0);
  }
};

migrateLogos();
