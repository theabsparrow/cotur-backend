import { VerificationStatus } from "@prisma/client";

export interface ICustomerFilters {
  name?: string;
  phoneNumber?: string;
  interestedProduct?: string;
  collectedById?: string;
  location?: string;
  verificationStatus?: VerificationStatus;
  startDate?: Date;
  endDate?: Date;
  searchTerm?: string;
}
