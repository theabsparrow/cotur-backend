export interface ICustomerHistoryResponse {
  id: string;
  customerId: string;
  oldValues: any;
  newValues: any;
  updatedAt: Date;
  updatedBy: {
    id: string;
    fullName: string;
    email: string;
  };
}
