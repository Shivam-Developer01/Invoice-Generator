import mongoose from "mongoose";
import { Readable } from "stream";

let companyLogosBucket = null;
let pdfsBucket = null;

/* ========================================================== */
/*                 COMPANY LOGOS GRIDFS BUCKET                */
/* ========================================================== */

/**
 * Returns the GridFS bucket instance for company logos (bucketName: companyLogos).
 */
export const getGridFSBucket = () => {
  if (!companyLogosBucket) {
    if (!mongoose.connection.db) {
      throw new Error("Database connection is not established yet.");
    }
    companyLogosBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: "companyLogos",
    });
  }
  return companyLogosBucket;
};

/**
 * Uploads an image buffer to MongoDB GridFS bucket companyLogos.
 */
export const uploadToGridFS = (buffer, filename = "logo.png", mimetype = "image/png") => {
  return new Promise((resolve, reject) => {
    try {
      const bucket = getGridFSBucket();
      const uploadStream = bucket.openUploadStream(filename, {
        contentType: mimetype,
        metadata: { contentType: mimetype },
      });

      const readable = new Readable();
      readable.push(buffer);
      readable.push(null);

      uploadStream.on("finish", () => {
        resolve(uploadStream.id);
      });

      uploadStream.on("error", (error) => {
        reject(error);
      });

      readable.pipe(uploadStream);
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Gets a file read stream and file metadata from GridFS bucket companyLogos by file ID.
 */
export const getGridFSFileStream = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return null;
  }

  const objectId = new mongoose.Types.ObjectId(fileId);
  const db = mongoose.connection.db;
  if (!db) return null;

  const files = await db.collection("companyLogos.files").find({ _id: objectId }).toArray();
  if (!files || files.length === 0) {
    return null;
  }

  const fileDoc = files[0];
  const bucket = getGridFSBucket();
  const downloadStream = bucket.openDownloadStream(objectId);

  return {
    stream: downloadStream,
    metadata: fileDoc.metadata || {},
    contentType: fileDoc.metadata?.contentType || fileDoc.contentType || "image/png",
    filename: fileDoc.filename,
    length: fileDoc.length,
  };
};

/**
 * Reads GridFS file completely into a Buffer (useful for PDFKit logo embedding).
 */
export const getGridFSFileBuffer = async (fileId) => {
  const result = await getGridFSFileStream(fileId);
  if (!result) return null;

  const chunks = [];
  for await (const chunk of result.stream) {
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
};

/**
 * Deletes a file from GridFS bucket companyLogos by file ID.
 */
export const deleteFromGridFS = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return;
  }

  try {
    const bucket = getGridFSBucket();
    await bucket.delete(new mongoose.Types.ObjectId(fileId));
  } catch (error) {
    console.error(`Failed to delete company logo GridFS file (${fileId}):`, error.message);
  }
};

/* ========================================================== */
/*                   DOCUMENT PDFS GRIDFS BUCKET              */
/* ========================================================== */

/**
 * Returns the single GridFS bucket instance for all document PDFs (bucketName: pdfs).
 */
export const getPdfsBucket = () => {
  if (!pdfsBucket) {
    if (!mongoose.connection.db) {
      throw new Error("Database connection is not established yet.");
    }
    pdfsBucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db, {
      bucketName: "pdfs",
    });
  }
  return pdfsBucket;
};

/**
 * Uploads a document PDF buffer to single GridFS bucket 'pdfs'.
 * @param {Buffer} buffer - PDF binary buffer
 * @param {string} filename - PDF file name (e.g. INVOICE-RKI-I-00001.pdf)
 * @param {string} mimetype - Content-Type (default: application/pdf)
 * @returns {Promise<{ fileId: mongoose.Types.ObjectId, size: number }>}
 */
export const uploadPdfToGridFS = (buffer, filename = "document.pdf", mimetype = "application/pdf") => {
  return new Promise((resolve, reject) => {
    try {
      const bucket = getPdfsBucket();
      const uploadStream = bucket.openUploadStream(filename, {
        contentType: mimetype,
        metadata: { contentType: mimetype },
      });

      const readable = new Readable();
      readable.push(buffer);
      readable.push(null);

      uploadStream.on("finish", () => {
        resolve({
          fileId: uploadStream.id,
          size: buffer.length,
        });
      });

      uploadStream.on("error", (error) => {
        reject(error);
      });

      readable.pipe(uploadStream);
    } catch (error) {
      reject(error);
    }
  });
};

/**
 * Gets a PDF read stream and metadata from single GridFS bucket 'pdfs' by file ID.
 * @param {string|mongoose.Types.ObjectId} fileId
 * @returns {Promise<{ stream: Readable, metadata: Object, contentType: string, filename: string, length: number } | null>}
 */
export const getPdfFileStream = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return null;
  }

  const objectId = new mongoose.Types.ObjectId(fileId);
  const db = mongoose.connection.db;
  if (!db) return null;

  const files = await db.collection("pdfs.files").find({ _id: objectId }).toArray();
  if (!files || files.length === 0) {
    return null;
  }

  const fileDoc = files[0];
  const bucket = getPdfsBucket();
  const downloadStream = bucket.openDownloadStream(objectId);

  return {
    stream: downloadStream,
    metadata: fileDoc.metadata || {},
    contentType: fileDoc.metadata?.contentType || fileDoc.contentType || "application/pdf",
    filename: fileDoc.filename,
    length: fileDoc.length,
  };
};

/**
 * Deletes a PDF file from single GridFS bucket 'pdfs' by file ID.
 * @param {string|mongoose.Types.ObjectId} fileId
 */
export const deletePdfFromGridFS = async (fileId) => {
  if (!fileId || !mongoose.Types.ObjectId.isValid(fileId)) {
    return;
  }

  try {
    const bucket = getPdfsBucket();
    await bucket.delete(new mongoose.Types.ObjectId(fileId));
  } catch (error) {
    console.error(`Failed to delete PDF GridFS file (${fileId}):`, error.message);
  }
};
