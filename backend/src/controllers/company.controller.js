import asyncHandler from "../middleware/async.middleware.js";
import ApiResponse from "../errors/ApiResponse.js";
import ApiError from "../errors/ApiError.js";
import { getGridFSFileStream } from "../utils/gridfs.js";

import {
  getCompanies,
  getCompanyById,
  getCompanyOptions,
  createCompany,
  updateCompany,
  updateCompanyStatus,
  uploadCompanyLogo,
} from "../services/company.service.js";

/* ========================================================== */
/*                    GET ALL COMPANIES                       */
/* ========================================================== */

export const getAll = asyncHandler(async (req, res) => {
  const companies = await getCompanies(req.query);

  return res
    .status(200)
    .json(new ApiResponse(200, "Companies fetched successfully", companies));
});

/* ========================================================== */
/*                    GET COMPANY BY ID                       */
/* ========================================================== */

export const getById = asyncHandler(async (req, res) => {
  const company = await getCompanyById(req.params.id);

  return res
    .status(200)
    .json(new ApiResponse(200, "Company fetched successfully", company));
});

//////////////////////

export const getOptions = asyncHandler(async (req, res) => {
  const companies = await getCompanyOptions();

  return res
    .status(200)
    .json(
      new ApiResponse(200, "Company options fetched successfully", companies),
    );
});

/* ========================================================== */
/*                    CREATE COMPANY                          */
/* ========================================================== */

export const create = asyncHandler(async (req, res) => {
  const company = await createCompany(req.body, req.file, req.user);

  return res
    .status(201)
    .json(new ApiResponse(201, "Company created successfully", company));
});

/* ========================================================== */
/*                    UPDATE COMPANY                          */
/* ========================================================== */

export const update = asyncHandler(async (req, res) => {
  const company = await updateCompany(req.params.id, req.body, req.file, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, "Company updated successfully", company));
});

/* ========================================================== */
/*               ACTIVATE / DEACTIVATE                        */
/* ========================================================== */

export const updateStatus = asyncHandler(async (req, res) => {
  const company = await updateCompanyStatus(
    req.params.id,
    req.body.isActive,
    req.user,
  );

  return res
    .status(200)
    .json(
      new ApiResponse(
        200,
        `Company ${
          req.body.isActive ? "activated" : "deactivated"
        } successfully`,
        company,
      ),
    );
});

/* ========================================================== */
/*                  UPLOAD COMPANY LOGO                       */
/* ========================================================== */

export const uploadLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, "Please upload a logo image.");
  }

  const company = await uploadCompanyLogo(req.params.id, req.file, req.user);

  return res
    .status(200)
    .json(new ApiResponse(200, "Company logo updated successfully", company));
});

/* ========================================================== */
/*                  GET COMPANY LOGO                          */
/* ========================================================== */

export const getLogo = asyncHandler(async (req, res) => {
  const { id } = req.params;
  let fileId = req.query.v || null;

  if (!fileId) {
    const company = await getCompanyById(id).catch(() => null);

    if (company && company.logoFileId) {
      fileId = company.logoFileId;
    } else if (company && company.logoUrl && company.logoUrl.startsWith("data:image/")) {
      const matches = company.logoUrl.match(/^data:(image\/[a-zA-Z+]+);base64,(.+)$/);
      if (matches) {
        const contentType = matches[1];
        const imageBuffer = Buffer.from(matches[2], "base64");
        res.setHeader("Content-Type", contentType);
        res.setHeader("Cache-Control", "public, max-age=86400");
        return res.send(imageBuffer);
      }
    } else {
      fileId = id;
    }
  }

  if (!fileId) {
    throw new ApiError(404, "Company logo not found");
  }

  const fileData = await getGridFSFileStream(fileId);

  if (!fileData) {
    throw new ApiError(404, "Company logo not found");
  }

  res.setHeader("Content-Type", fileData.contentType || "image/png");
  res.setHeader("Cache-Control", "public, max-age=86400");
  if (fileData.length) {
    res.setHeader("Content-Length", fileData.length);
  }

  fileData.stream.pipe(res);
});
