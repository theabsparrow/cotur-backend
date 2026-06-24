import crypto from "crypto";

/**
 * Generates a cryptographically secure 6-digit numeric OTP code.
 */
export const generateOTP = (): string => {
  const val = crypto.randomInt(100000, 1000000);
  return val.toString();
};
