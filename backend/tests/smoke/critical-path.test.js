import "../setup/testSetup.js";
import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import User from "../../src/models/user.model.js";

describe("CRITICAL SMOKE TEST - Core Business Pipeline", () => {
  it("should complete full business flow: Login -> Company -> Logo -> Customer -> Document -> PDF Stream", async () => {
    // 1. Seed User
    await User.create({
      name: "Smoke Test User",
      email: "smoke@example.com",
      password: "password123",
      role: "CO_FOUNDER",
      isActive: true,
    });

    // 2. Authenticate
    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "smoke@example.com", password: "password123" });

    expect(loginRes.status).toBe(200);
    const token = loginRes.body.data.token;
    expect(token).toBeTruthy();

    // 3. Create Company
    const companyRes = await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${token}`)
      .send({
        companyName: "Smoke Test Company Ltd",
        pan: "ABCDE1234F",
        gstin: "27ABCDE1234F1Z5",
        email: "info@smoketest.com",
        phone: "9876543210",
      });

    expect(companyRes.status).toBe(201);
    const companyId = companyRes.body.data._id;

    // 4. Upload Company Logo (GridFS companyLogos)
    const pngBuffer = Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
      "base64",
    );

    const logoRes = await request(app)
      .post(`/api/v1/companies/${companyId}/logo`)
      .set("Authorization", `Bearer ${token}`)
      .attach("logo", pngBuffer, "logo.png");

    expect(logoRes.status).toBe(200);

    // 5. Create Customer
    const customerRes = await request(app)
      .post("/api/v1/customers")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerName: "Smoke Customer Corp",
        contactPerson: "Bob Smith",
        email: "bob@smokecorp.com",
        phone: "9876543210",
      });

    expect(customerRes.status).toBe(201);
    const customerId = customerRes.body.data._id;

    // 6. Create Document
    const docRes = await request(app)
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${token}`)
      .send({
        documentType: "INVOICE",
        companyId,
        customerId,
        items: [{ description: "Smoke Test Item", amount: 2000 }],
        taxes: [{ name: "CGST", percentage: 9 }, { name: "SGST", percentage: 9 }],
      });

    expect(docRes.status).toBe(201);
    const docId = docRes.body.data._id;

    // 7. Stream PDF (GridFS pdfs)
    const pdfRes = await request(app)
      .get(`/api/v1/documents/${docId}/pdf`)
      .set("Authorization", `Bearer ${token}`);

    expect(pdfRes.status).toBe(200);
    expect(pdfRes.headers["content-type"]).toBe("application/pdf");
    expect(pdfRes.body.length).toBeGreaterThan(0);
  });
});
