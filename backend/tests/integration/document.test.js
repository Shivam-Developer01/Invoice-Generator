import "../setup/testSetup.js";
import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import User from "../../src/models/user.model.js";

describe("Document Integration Tests (/api/v1/documents & PDF GridFS)", () => {
  let token;
  let companyId;
  let customerId;

  beforeEach(async () => {
    await User.create({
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

    const companyRes = await request(app)
      .post("/api/v1/companies")
      .set("Authorization", `Bearer ${token}`)
      .send({
        companyName: "RKI Global Technologies",
        pan: "ABCDE1234F",
        gstin: "27ABCDE1234F1Z5",
        email: "info@rkiglobal.com",
        phone: "9876543210",
      });

    companyId = companyRes.body.data._id;

    const customerRes = await request(app)
      .post("/api/v1/customers")
      .set("Authorization", `Bearer ${token}`)
      .send({
        customerName: "Acme Enterprises",
        contactPerson: "Jane Smith",
        email: "jane@acme.com",
        phone: "9876543210",
        pan: "ABCDE5678G",
        gstin: "27ABCDE5678G1Z2",
      });

    customerId = customerRes.body.data._id;
  });

  it("should create an Invoice, generate PDF in-memory, and store in GridFS pdfs bucket", async () => {
    const documentPayload = {
      documentType: "INVOICE",
      companyId,
      customerId,
      items: [
        {
          description: "Software Development Services",
          hsnSacCode: "998314",
          amount: 10000,
        },
      ],
      taxes: [
        { name: "CGST", percentage: 9 },
        { name: "SGST", percentage: 9 },
      ],
      notes: "Payment due within 15 days.",
    };

    const res = await request(app)
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${token}`)
      .send(documentPayload);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);

    const doc = res.body.data;
    expect(doc.documentType).toBe("INVOICE");
    expect(doc.documentNumber).toMatch(/^RKI-I-/);
    expect(doc.subtotal).toBe(10000);
    expect(doc.totalTax).toBe(1800);
    expect(doc.totalAmount).toBe(11800);

    // Verify GridFS PDF metadata
    expect(doc.pdf).toBeTruthy();
    expect(doc.pdf.fileId).toBeTruthy();
    expect(doc.pdf.fileName).toMatch(/\.pdf$/);

    // Stream PDF download endpoint test
    const downloadRes = await request(app)
      .get(`/api/v1/documents/${doc._id}/pdf`)
      .set("Authorization", `Bearer ${token}`);

    expect(downloadRes.status).toBe(200);
    expect(downloadRes.headers["content-type"]).toBe("application/pdf");
    expect(downloadRes.headers["content-disposition"]).toMatch(/attachment/);
  });

  it("should regenerate PDF and safely replace GridFS file", async () => {
    const documentPayload = {
      documentType: "PROFORMA",
      companyId,
      customerId,
      items: [{ description: "Consulting Services", amount: 5000 }],
      taxes: [{ name: "IGST", percentage: 18 }],
    };

    const createRes = await request(app)
      .post("/api/v1/documents")
      .set("Authorization", `Bearer ${token}`)
      .send(documentPayload);

    const docId = createRes.body.data._id;
    const initialFileId = createRes.body.data.pdf?.fileId;

    const regenRes = await request(app)
      .post(`/api/v1/documents/${docId}/regenerate-pdf`)
      .set("Authorization", `Bearer ${token}`);

    expect(regenRes.status).toBe(200);
    expect(regenRes.body.data.pdf.fileId).toBeTruthy();
    // New file ID should be created
    expect(regenRes.body.data.pdf.fileId).not.toBe(initialFileId);
  });
});
