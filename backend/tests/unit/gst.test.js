import { describe, it, expect } from "vitest";

// Re-implement or import exact pure helper logic from document.service.js
const calculateSubtotal = (items) => {
  return items.reduce((total, item) => total + Number(item.amount), 0);
};

const calculateTaxes = (subtotal, taxes = []) => {
  const calculatedTaxes = taxes.map((tax) => {
    const amount = Number(((subtotal * tax.percentage) / 100).toFixed(2));
    return {
      name: tax.name,
      percentage: tax.percentage,
      amount,
    };
  });

  const totalTax = calculatedTaxes.reduce((sum, tax) => sum + tax.amount, 0);

  return {
    taxes: calculatedTaxes,
    totalTax: Number(totalTax.toFixed(2)),
  };
};

const calculateTotalAmount = (subtotal, totalTax) => {
  return Number((subtotal + totalTax).toFixed(2));
};

describe("GST & Tax Calculation Unit Tests", () => {
  describe("calculateSubtotal", () => {
    it("should correctly sum single item amount", () => {
      const items = [{ description: "Item 1", amount: 1000 }];
      expect(calculateSubtotal(items)).toBe(1000);
    });

    it("should correctly sum multiple item amounts", () => {
      const items = [
        { description: "Item 1", amount: 1500.5 },
        { description: "Item 2", amount: 2499.5 },
      ];
      expect(calculateSubtotal(items)).toBe(4000);
    });

    it("should return 0 for empty items array", () => {
      expect(calculateSubtotal([])).toBe(0);
    });
  });

  describe("calculateTaxes", () => {
    it("should correctly calculate CGST and SGST at 9% each", () => {
      const subtotal = 1000;
      const taxes = [
        { name: "CGST", percentage: 9 },
        { name: "SGST", percentage: 9 },
      ];

      const result = calculateTaxes(subtotal, taxes);

      expect(result.taxes).toHaveLength(2);
      expect(result.taxes[0]).toEqual({ name: "CGST", percentage: 9, amount: 90 });
      expect(result.taxes[1]).toEqual({ name: "SGST", percentage: 9, amount: 90 });
      expect(result.totalTax).toBe(180);
    });

    it("should correctly calculate IGST at 18%", () => {
      const subtotal = 5000;
      const taxes = [{ name: "IGST", percentage: 18 }];

      const result = calculateTaxes(subtotal, taxes);

      expect(result.taxes[0].amount).toBe(900);
      expect(result.totalTax).toBe(900);
    });

    it("should handle 0% tax gracefully", () => {
      const subtotal = 2000;
      const taxes = [{ name: "IGST", percentage: 0 }];

      const result = calculateTaxes(subtotal, taxes);

      expect(result.taxes[0].amount).toBe(0);
      expect(result.totalTax).toBe(0);
    });

    it("should handle decimal precision rounding to 2 decimal places", () => {
      const subtotal = 333.33;
      const taxes = [
        { name: "CGST", percentage: 9 },
        { name: "SGST", percentage: 9 },
      ];

      const result = calculateTaxes(subtotal, taxes);

      expect(result.taxes[0].amount).toBe(30);
      expect(result.taxes[1].amount).toBe(30);
      expect(result.totalTax).toBe(60);
    });

    it("should return 0 total tax when no taxes applied", () => {
      const result = calculateTaxes(1000, []);
      expect(result.taxes).toEqual([]);
      expect(result.totalTax).toBe(0);
    });
  });

  describe("calculateTotalAmount", () => {
    it("should calculate grand total as subtotal + totalTax", () => {
      expect(calculateTotalAmount(1000, 180)).toBe(1180);
    });

    it("should correctly handle decimal subtotal and tax amounts", () => {
      expect(calculateTotalAmount(1250.75, 225.14)).toBe(1475.89);
    });
  });
});
