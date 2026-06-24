export interface IAuditLogFilters {
  userId?: string;
  role?: string;
  action?: string;
  module?: string;
  startDate?: Date;
  endDate?: Date;
  customerName?: string;
  phoneNumber?: string;
  searchTerm?: string;
}
export interface IAuditLogQueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
