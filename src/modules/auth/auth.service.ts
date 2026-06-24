import bcrypt from "bcryptjs";
import { OtpType, ResetMethod, Role } from "@prisma/client";
import { prisma } from "../../config/prisma";
import ApiError from "../../utils/ApiError";
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from "../../utils/jwt";
import { generateOTP } from "../../utils/generateOTP";
import { SmsService } from "../../services/sms.service";
import { EmailService } from "../../services/email.service";
import { ILoginResponse, IRefreshTokenResponse } from "./auth.interface";

export class AuthService {
  /**
   * Logs a user in by checking credentials and generating JWT access and refresh tokens.
   */
  public static async login(email: string, password: string): Promise<ILoginResponse> {
    const user = await prisma.user.findUnique({
      where: { email },
    });

    if (!user) {
      throw new ApiError(401, "Invalid email or password");
    }

    if (user.status === "DISABLED") {
      throw new ApiError(403, "Your account has been deactivated. Please contact support.");
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);
    if (!isPasswordMatch) {
      throw new ApiError(401, "Invalid email or password");
    }

    const payload = { userId: user.id, role: user.role };
    const accessToken = generateAccessToken(payload);
    const refreshToken = generateRefreshToken(payload);

    // Save refresh token to DB
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7); // 7 days matching token lifespan

    await prisma.refreshToken.create({
      data: {
        userId: user.id,
        token: refreshToken,
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        role: user.role,
        status: user.status,
      },
    };
  }

  /**
   * Logs out a user by invalidating the refresh token.
   */
  public static async logout(token: string): Promise<void> {
    const refreshToken = await prisma.refreshToken.findUnique({
      where: { token },
    });

    if (refreshToken) {
      await prisma.refreshToken.update({
        where: { id: refreshToken.id },
        data: { isRevoked: true },
      });
    }
  }

  /**
   * Handles refresh token rotation (re-auth).
   * Implements replay attack protection: if a token is reused, all tokens in the user's family are revoked.
   */
  public static async rotateTokens(token: string): Promise<IRefreshTokenResponse> {
    let payload;
    try {
      payload = verifyRefreshToken(token);
    } catch (err) {
      throw new ApiError(401, "Invalid or expired refresh token");
    }

    const refreshTokenRecord = await prisma.refreshToken.findUnique({
      where: { token },
      include: { user: true },
    });

    if (!refreshTokenRecord) {
      throw new ApiError(401, "Refresh token not found");
    }

    // Replay attack protection
    if (refreshTokenRecord.isUsed || refreshTokenRecord.isRevoked) {
      // Invalidate all tokens for this user
      await prisma.refreshToken.updateMany({
        where: { userId: refreshTokenRecord.userId },
        data: { isRevoked: true },
      });
      throw new ApiError(401, "Token reuse detected. All sessions revoked for safety.");
    }

    if (new Date() > refreshTokenRecord.expiresAt) {
      throw new ApiError(401, "Refresh token has expired");
    }

    if (refreshTokenRecord.user.status === "DISABLED") {
      throw new ApiError(403, "User account is disabled");
    }

    // Mark current token as used
    await prisma.refreshToken.update({
      where: { id: refreshTokenRecord.id },
      data: { isUsed: true },
    });

    // Generate new pair
    const jwtPayload = { userId: refreshTokenRecord.userId, role: refreshTokenRecord.user.role };
    const newAccessToken = generateAccessToken(jwtPayload);
    const newRefreshToken = generateRefreshToken(jwtPayload);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Save new refresh token
    await prisma.refreshToken.create({
      data: {
        userId: refreshTokenRecord.userId,
        token: newRefreshToken,
        expiresAt,
      },
    });

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
    };
  }

  /**
   * Changes a user's password. Revokes all current active sessions (refresh tokens).
   */
  public static async changePassword(userId: string, oldPassword: string, newPassword: string): Promise<void> {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    const isMatch = await bcrypt.compare(oldPassword, user.password);
    if (!isMatch) {
      throw new ApiError(400, "Incorrect old password");
    }

    const hashedNewPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction(async (tx) => {
      // Update password
      await tx.user.update({
        where: { id: userId },
        data: { password: hashedNewPassword },
      });

      // Revoke all refresh tokens (forces re-login across all devices)
      await tx.refreshToken.updateMany({
        where: { userId },
        data: { isRevoked: true },
      });
    });
  }

  /**
   * Initiates forgot password flow by generating and sending OTP to user.
   */
  public static async forgotPassword(method: "EMAIL" | "PHONE", target: string): Promise<void> {
    // 1. Verify user exists with this email/phone
    const user = await prisma.user.findFirst({
      where: method === "EMAIL" ? { email: target } : { phoneNumber: target },
    });

    if (!user) {
      throw new ApiError(404, `No user found with this ${method.toLowerCase()}`);
    }

    if (user.status === "DISABLED") {
      throw new ApiError(403, "This account is disabled");
    }

    const otpType = method === "EMAIL" ? OtpType.EMAIL_RESET : OtpType.PHONE_RESET;

    // 2. Check resend cooldown
    const existingOtp = await prisma.otp.findFirst({
      where: { target, type: otpType },
      orderBy: { createdAt: "desc" },
    });

    if (existingOtp && existingOtp.cooldownUntil && new Date() < existingOtp.cooldownUntil) {
      const remainingSeconds = Math.ceil((existingOtp.cooldownUntil.getTime() - Date.now()) / 1000);
      throw new ApiError(429, `Please wait ${remainingSeconds} seconds before requesting a new OTP`);
    }

    // 3. Generate OTP & configure timelines
    const otpCode = generateOTP();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins validity
    const cooldownUntil = new Date(Date.now() + 60 * 1000);  // 1 min cooldown

    await prisma.otp.create({
      data: {
        type: otpType,
        target,
        code: otpCode,
        expiresAt,
        cooldownUntil,
      },
    });

    // 4. Send OTP
    const messageBody = `Your password reset OTP is ${otpCode}. It is valid for 5 minutes.`;
    if (method === "EMAIL") {
      await EmailService.sendEmail(
        target,
        "Password Reset OTP - Customer Data Management",
        messageBody,
        `<p>${messageBody}</p>`
      );
    } else {
      const smsSent = await SmsService.sendSms(target, messageBody);
      if (!smsSent) {
        throw new ApiError(500, "Failed to send password reset OTP via SMS");
      }
    }
  }

  /**
   * Verifies the password reset OTP.
   */
  public static async verifyResetOtp(method: "EMAIL" | "PHONE", target: string, code: string): Promise<void> {
    const otpType = method === "EMAIL" ? OtpType.EMAIL_RESET : OtpType.PHONE_RESET;

    // Get latest active OTP
    const otpRecord = await prisma.otp.findFirst({
      where: { target, type: otpType },
      orderBy: { createdAt: "desc" },
    });

    if (!otpRecord) {
      throw new ApiError(400, "No OTP requests found for this target");
    }

    if (new Date() > otpRecord.expiresAt) {
      throw new ApiError(400, "OTP has expired. Please request a new one.");
    }

    if (otpRecord.attempts >= 3) {
      throw new ApiError(400, "Maximum validation attempts exceeded. Please request a new OTP.");
    }

    // Match code
    if (otpRecord.code !== code) {
      await prisma.otp.update({
        where: { id: otpRecord.id },
        data: { attempts: { increment: 1 } },
      });
      throw new ApiError(400, "Invalid OTP code");
    }

    // Fetch user
    const user = await prisma.user.findFirst({
      where: method === "EMAIL" ? { email: target } : { phoneNumber: target },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // OTP matches. Create or update PasswordReset record to "isVerified"
    const resetExpiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins to perform password reset
    
    await prisma.passwordReset.create({
      data: {
        userId: user.id,
        method: method as ResetMethod,
        code: code,
        isVerified: true,
        expiresAt: resetExpiresAt,
      },
    });

    // Delete the verified OTP record to clean up
    await prisma.otp.delete({
      where: { id: otpRecord.id },
    });
  }

  /**
   * Resets the password using verified OTP request credentials.
   */
  public static async resetPassword(target: string, code: string, newPassword: string): Promise<void> {
    // 1. Find user
    const user = await prisma.user.findFirst({
      where: target.includes("@") ? { email: target } : { phoneNumber: target },
    });

    if (!user) {
      throw new ApiError(404, "User not found");
    }

    // 2. Find verified PasswordReset token
    const passwordReset = await prisma.passwordReset.findFirst({
      where: {
        userId: user.id,
        code,
        isVerified: true,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!passwordReset) {
      throw new ApiError(400, "Invalid or unverified password reset session");
    }

    if (new Date() > passwordReset.expiresAt) {
      throw new ApiError(400, "Password reset session has expired");
    }

    // 3. Perform Password Reset
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    await prisma.$transaction(async (tx) => {
      // Update password
      await tx.user.update({
        where: { id: user.id },
        data: { password: hashedPassword },
      });

      // Revoke all sessions
      await tx.refreshToken.updateMany({
        where: { userId: user.id },
        data: { isRevoked: true },
      });

      // Clean up verified reset requests
      await tx.passwordReset.deleteMany({
        where: { userId: user.id },
      });
    });
  }
}
