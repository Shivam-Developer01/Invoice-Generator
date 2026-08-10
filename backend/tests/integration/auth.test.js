import "../setup/testSetup.js";
import { describe, it, expect, beforeEach } from "vitest";
import request from "supertest";
import app from "../../src/app.js";
import User from "../../src/models/user.model.js";

describe("Auth Integration Tests (/api/v1/auth & /profile)", () => {
  beforeEach(async () => {
    await User.create({
      name: "Test Admin",
      email: "admin@example.com",
      password: "password123",
      role: "CO_FOUNDER",
      isActive: true,
    });
  });

  describe("POST /api/v1/auth/login", () => {
    it("should authenticate valid user and return token", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "admin@example.com",
          password: "password123",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toHaveProperty("token");
      expect(res.body.data.user.email).toBe("admin@example.com");
    });

    it("should reject invalid password with 401", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "admin@example.com",
          password: "wrongpassword",
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
    });

    it("should reject non-existent user with 401", async () => {
      const res = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "nobody@example.com",
          password: "password123",
        });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /profile", () => {
    it("should fetch user profile with valid Bearer token", async () => {
      const loginRes = await request(app)
        .post("/api/v1/auth/login")
        .send({
          email: "admin@example.com",
          password: "password123",
        });

      const token = loginRes.body.data.token;

      const profileRes = await request(app)
        .get("/profile")
        .set("Authorization", `Bearer ${token}`);

      expect(profileRes.status).toBe(200);
      expect(profileRes.body.data.email).toBe("admin@example.com");
    });

    it("should reject request missing authorization token with 401", async () => {
      const res = await request(app).get("/profile");
      expect(res.status).toBe(401);
    });
  });
});
