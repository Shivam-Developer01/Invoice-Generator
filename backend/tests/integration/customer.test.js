import "../setup/testSetup.js";
import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import User from "../../src/models/user.model.js";

describe("Customer Integration Tests (/api/v1/customers)", () => {
  let token;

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
  });

  const validCustomerData = {
    customerName: "Acme Enterprises Ltd",
    contactPerson: "John Doe",
    email: "john@acme.com",
    phone: "9876543210",
    pan: "ABCDE5678G",
    gstin: "27ABCDE5678G1Z2",
    billingAddress: {
      addressLine1: "123 Business Park",
      city: "Mumbai",
      state: "Maharashtra",
      country: "India",
      pincode: "400001",
    },
  };

  it("should create a new customer successfully", async () => {
    const res = await request(app)
      .post("/api/v1/customers")
      .set("Authorization", `Bearer ${token}`)
      .send(validCustomerData);

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.customerName).toBe("Acme Enterprises Ltd");
    expect(res.body.data.customerCode).toBeTruthy();
  });

  it("should fetch list of customers", async () => {
    await request(app)
      .post("/api/v1/customers")
      .set("Authorization", `Bearer ${token}`)
      .send(validCustomerData);

    const res = await request(app)
      .get("/api/v1/customers")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data.data)).toBe(true);
    expect(res.body.data.data.length).toBeGreaterThan(0);
  });
});
