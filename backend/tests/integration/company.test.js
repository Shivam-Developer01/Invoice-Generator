import "../setup/testSetup.js";
import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import User from "../../src/models/user.model.js";

describe("Company Integration Tests (/api/v1/companies)", () => {
  let token;
  let adminUser;

  beforeEach(async () => {
    adminUser = await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      password: "password123",
      role: "CO_FOUNDER",
      isActive: true,
    });

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({
        email: "admin@example.com",
        password: "password123",
      });

    token = loginRes.body.data.token;
  });

  const validCompanyData = {
    companyName: "RKI Global Technologies",
    pan: "ABCDE1234F",
    gstin: "27ABCDE1234F1Z5",
    email: "info@rkiglobal.com",
    phone: "9876543210",
  };

  it("should create a new company successfully", async () => {
    const res = await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${token}`)
      .send(validCompanyData);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.companyName).toBe("RKI Global Technologies");
    expect(res.body.data).toHaveProperty("_id");
  });

  it("should fetch list of companies", async () => {
    await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${token}`)
      .send(validCompanyData);

    const res = await request(app)
      .get("/api/v1/companies")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.data.length).toBeGreaterThan(0);
  });

  it("should upload company logo to GridFS and stream it via GET logo endpoint", async () => {
    const createRes = await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${token}`)
      .send(validCompanyData);

    const companyId = createRes.body.data._id;

    // 1x1 transparent PNG buffer
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );

    const uploadRes = await request(app)
      .post(`/api/v1/companies/${companyId}/logo`)
      .set("Authorization", `Bearer ${token}`)
      .attach("logo", pngBuffer, "test_logo.png");

    expect(uploadRes.status).toBe(200);
    expect(uploadRes.body.data.logoFileId).toBeTruthy();

    const logoStreamRes = await request(app).get(`/api/v1/companies/${companyId}/logo`);

    expect(logoStreamRes.status).toBe(200);
    expect(logoStreamRes.headers["content-type"]).toMatch(/image/);
  });
});
