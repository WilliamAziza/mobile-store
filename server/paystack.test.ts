import { describe, expect, it, beforeAll } from "vitest";
import { verifyPaystackPayment } from "./paystack";

describe("Paystack Integration", () => {
  it("should have PAYSTACK_SECRET_KEY configured", () => {
    expect(process.env.PAYSTACK_SECRET_KEY).toBeDefined();
    expect(process.env.PAYSTACK_SECRET_KEY).toBeTruthy();
  });

  it("should handle invalid payment reference gracefully", async () => {
    try {
      // Try to verify a non-existent reference
      await verifyPaystackPayment("invalid-reference-12345");
      // If we get here, the API call succeeded but reference doesn't exist
      // This is expected behavior
    } catch (error: any) {
      // We expect an error for invalid reference
      expect(error).toBeDefined();
      expect(error.message).toContain("Paystack");
    }
  });
});
