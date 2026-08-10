import { describe, it, expect } from "vitest";

const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[A-Z0-9]{3}$/;
const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const IFSC_REGEX = /^[A-Z]{4}0[A-Z0-9]{6}$/;

describe("Validation Regex Pattern Unit Tests", () => {
  describe("GSTIN Validator", () => {
    it("should accept valid GSTIN string", () => {
      expect(GSTIN_REGEX.test("27AAACR1234K1Z1")).toBe(true);
    });

    it("should reject invalid GSTIN string", () => {
      expect(GSTIN_REGEX.test("INVALID_GSTIN")).toBe(false);
      expect(GSTIN_REGEX.test("27AAACR1234K1Z")).toBe(false);
    });
  });

  describe("PAN Validator", () => {
    it("should accept valid PAN string", () => {
      expect(PAN_REGEX.test("ABCDE1234F")).toBe(true);
    });

    it("should reject invalid PAN string", () => {
      expect(PAN_REGEX.test("12345ABCDE")).toBe(false);
      expect(PAN_REGEX.test("ABCDE12345")).toBe(false);
    });
  });

  describe("IFSC Code Validator", () => {
    it("should accept valid IFSC code", () => {
      expect(IFSC_REGEX.test("SBIN0001234")).toBe(true);
      expect(IFSC_REGEX.test("HDFC0000001")).toBe(true);
    });

    it("should reject invalid IFSC code", () => {
      expect(IFSC_REGEX.test("SBIN1001234")).toBe(false); // 5th char must be 0
      expect(IFSC_REGEX.test("SBI0001234")).toBe(false);
    });
  });
});
