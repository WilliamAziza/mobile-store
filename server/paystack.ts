/**
 * Paystack payment service helper
 * Handles payment initialization and verification
 */

const PAYSTACK_BASE_URL = "https://api.paystack.co";

export interface PaystackInitializeResponse {
  status: boolean;
  message: string;
  data?: {
    authorization_url: string;
    access_code: string;
    reference: string;
  };
}

export interface PaystackVerifyResponse {
  status: boolean;
  message: string;
  data?: {
    id: number;
    reference: string;
    amount: number;
    paid_at: string;
    status: string;
    customer: {
      id: number;
      email: string;
      customer_code: string;
      first_name: string;
      last_name: string;
      phone: string;
    };
    metadata: Record<string, unknown>;
  };
}

/**
 * Initialize a Paystack payment transaction
 * @param email Customer email
 * @param amount Amount in kobo (multiply by 100 for naira/cedis)
 * @param reference Unique reference for the transaction
 * @param metadata Additional data to attach to the transaction
 * @returns Payment authorization URL and reference
 */
export async function initializePaystackPayment(
  email: string,
  amount: number,
  reference: string,
  metadata?: Record<string, unknown>
): Promise<PaystackInitializeResponse> {
  const paystackKey = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  try {
    const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/initialize`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${paystackKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        amount,
        reference,
        metadata,
      }),
    });

    const data = (await response.json()) as PaystackInitializeResponse;

    if (!response.ok) {
      console.error("[Paystack] Initialization failed:", data);
      throw new Error(`Paystack initialization failed: ${data.message}`);
    }

    return data;
  } catch (error) {
    console.error("[Paystack] Error initializing payment:", error);
    throw error;
  }
}

/**
 * Verify a Paystack payment transaction
 * @param reference The payment reference to verify
 * @returns Payment details if successful
 */
export async function verifyPaystackPayment(reference: string): Promise<PaystackVerifyResponse> {
  const paystackKey = process.env.PAYSTACK_SECRET_KEY;
  if (!paystackKey) {
    throw new Error("PAYSTACK_SECRET_KEY is not configured");
  }

  try {
    const response = await fetch(`${PAYSTACK_BASE_URL}/transaction/verify/${reference}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${paystackKey}`,
        "Content-Type": "application/json",
      },
    });

    const data = (await response.json()) as PaystackVerifyResponse;

    if (!response.ok) {
      console.error("[Paystack] Verification failed:", data);
      throw new Error(`Paystack verification failed: ${data.message}`);
    }

    return data;
  } catch (error) {
    console.error("[Paystack] Error verifying payment:", error);
    throw error;
  }
}

/**
 * Generate a unique order reference
 */
export function generateOrderReference(): string {
  const timestamp = Date.now();
  const random = Math.floor(Math.random() * 10000);
  return `ORD-${timestamp}-${random}`;
}

/**
 * Format amount to kobo (multiply by 100)
 */
export function formatAmountToKobo(amount: number): number {
  return Math.round(amount * 100);
}

/**
 * Format amount from kobo to naira/cedis (divide by 100)
 */
export function formatAmountFromKobo(amount: number): number {
  return amount / 100;
}
