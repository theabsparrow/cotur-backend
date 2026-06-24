import * as XLSX from "xlsx";
import { CustomerService } from "../customers/customer.service";
import { ICustomerFilters } from "../customers/customer.interface";
import { Role } from "@prisma/client";

export class ExportService {
  /**
   * Fetches customer records matching active filters (without pagination limits)
   * and formats them into a worksheet workbook.
   */
  public static async exportCustomers(
    user: { userId: string; role: Role },
    filters: ICustomerFilters
  ): Promise<XLSX.WorkBook> {
    // Retrieve up to 1 million records matching the active filters
    const result = await CustomerService.getCustomers(
      user,
      filters,
      { page: 1, limit: 1000000, sortBy: "createdAt", sortOrder: "desc" }
    );

    const customers = result.data;

    // Map database fields to clean export titles
    const formattedData = customers.map((c) => ({
      "Customer Name": c.name,
      "Phone Number": c.phoneNumber,
      "Location": c.location,
      "Interested Product Name": c.interestedProduct,
      "Verification Status": c.verificationStatus,
      "Agent Name": c.collectedBy.fullName,
      "Collection Date": c.collectionDate.toISOString().split("T")[0],
    }));

    // Generate Excel worksheet
    const worksheet = XLSX.utils.json_to_sheet(formattedData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Customers");

    return workbook;
  }
}
