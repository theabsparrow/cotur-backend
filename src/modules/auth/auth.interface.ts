import { Role } from "@prisma/client";

export interface ILoginResponse {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    fullName: string;
    email: string;
    phoneNumber: string;
    role: Role;
    status: string;
  };
}

export interface IRefreshTokenResponse {
  accessToken: string;
  refreshToken: string;
}

export type IResetMethod = "EMAIL" | "PHONE";
