import { describe, it, expect } from "vitest";

const formatDocumentNumber = (settings, documentType) => {
  const document = settings.documentPrefixes.find(
    (item) => item.type === documentType,
  );

  if (!document) {
    throw new Error(`Prefix not configured for ${documentType}`);
  }

  return (
    settings.companyPrefix +
    settings.separator +
    document.prefix +
    settings.separator +
    settings.financialYear +
    String(settings.currentSequence).padStart(3, "0")
  );
};

describe("Document Number Format Unit Tests", () => {
  const defaultSettings = {
    companyPrefix: "RKI",
    separator: "-",
    financialYear: "26",
    currentSequence: 1,
    documentPrefixes: [
      { type: "INVOICE", prefix: "I" },
      { type: "PROFORMA", prefix: "P" },
      { type: "CREDIT_NOTE", prefix: "C" },
    ],
  };

  it("should format Invoice document number correctly", () => {
    const formatted = formatDocumentNumber(defaultSettings, "INVOICE");
    expect(formatted).toBe("RKI-I-26001");
  });

  it("should format Proforma document number correctly", () => {
    const formatted = formatDocumentNumber(defaultSettings, "PROFORMA");
    expect(formatted).toBe("RKI-P-26001");
  });

  it("should format Credit Note document number correctly", () => {
    const formatted = formatDocumentNumber(defaultSettings, "CREDIT_NOTE");
    expect(formatted).toBe("RKI-C-26001");
  });

  it("should pad sequence numbers up to 3 digits minimum", () => {
    const settings = { ...defaultSettings, currentSequence: 42 };
    const formatted = formatDocumentNumber(settings, "INVOICE");
    expect(formatted).toBe("RKI-I-26042");
  });

  it("should handle multi-digit sequence numbers above 999 without truncation", () => {
    const settings = { ...defaultSettings, currentSequence: 1024 };
    const formatted = formatDocumentNumber(settings, "INVOICE");
    expect(formatted).toBe("RKI-I-261024");
  });

  it("should throw an error for unsupported document type", () => {
    expect(() => formatDocumentNumber(defaultSettings, "INVALID_TYPE")).toThrow(
      "Prefix not configured for INVALID_TYPE",
    );
  });
});
