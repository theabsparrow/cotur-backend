import { Role, UserStatus } from "@prisma/client";

export interface IUserFilters {
  searchTerm?: string;
  role?: Role;
  status?: UserStatus;
}
export type IUserCreateInput = {
  fullName: string;
  email: string;
  phoneNumber: string;
  password?: string;
  role: Role;
  status?: UserStatus;
};
