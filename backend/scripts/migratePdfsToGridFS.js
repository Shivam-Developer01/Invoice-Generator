import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import mongoose from "mongoose";

import Document from "../src/models/document.model.js";
import Company from "../src/models/company.model.js";
import generatePdf from "../src/utils/generatePdf.js";
import { uploadPdfToGridFS } from "../src/utils/gridfs.js";

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  console.error("Error: MONGODB_URI environment variable is required.");
  process.exit(1);
}

const migratePdfs = async () => {
  try {
    console.log("Connecting to MongoDB...");
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB successfully.\n");

    const documentsToMigrate = await Document.find({
      $or: [{ "pdf.fileId": null }, { "pdf.fileId": { $exists: false } }],
    });

    console.log(`Found ${documentsToMigrate.length} documents requiring PDF migration to GridFS.\n`);

    let successCount = 0;
    let failCount = 0;

    for (const document of documentsToMigrate) {
      console.log(`Processing Document "${document.documentNumber}" (${document.documentType})...`);

      try {
        let pdfBuffer = null;
        let fileName = document.pdf?.fileName || `${document.documentNumber}.pdf`;

        if (document.pdf?.filePath) {
          const localPath = path.join(process.cwd(), "src", document.pdf.filePath);
          const altLocalPath = path.join(process.cwd(), document.pdf.filePath);

          if (fs.existsSync(localPath)) {
            pdfBuffer = fs.readFileSync(localPath);
          } else if (fs.existsSync(altLocalPath)) {
            pdfBuffer = fs.readFileSync(altLocalPath);
          }
        }

        if (!pdfBuffer || pdfBuffer.length === 0) {
          console.log(`  Local PDF file not found for "${document.documentNumber}". Regenerating in-memory...`);
          const company = await Company.findById(document.companyId);
          if (!company) {
            console.warn(`  ⚠️ Company not found for document "${document.documentNumber}". Skipping.`);
            failCount++;
            continue;
          }

          const pdfResult = await generatePdf({ document, company });
          pdfBuffer = pdfResult.buffer;
          fileName = pdfResult.fileName;
        }

        const { fileId, size } = await uploadPdfToGridFS(
          pdfBuffer,
          fileName,
          "application/pdf",
        );

        document.pdf = {
          fileId,
          fileName,
          filePath: "",
          contentType: "application/pdf",
          size,
          generatedAt: document.pdf?.generatedAt || new Date(),
        };

        await document.save();

        console.log(`  ✅ Migrated PDF to GridFS file ID: ${fileId} (${size} bytes)`);
        successCount++;
      } catch (err) {
        console.error(`  ❌ Failed to migrate PDF for "${document.documentNumber}":`, err.message);
        failCount++;
      }
    }

    console.log("\n=========================================");
    console.log("PDF Migration Summary:");
    console.log(`  Total Evaluated: ${documentsToMigrate.length}`);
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

migratePdfs();
