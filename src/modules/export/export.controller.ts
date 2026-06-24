import { Request, Response } from "express";
import * as XLSX from "xlsx";
import catchAsync from "../../utils/catchAsync";
import { ExportService } from "./export.service";
import { logActivity } from "../../middlewares/audit.middleware";

const parseFilters = (req: Request) => {
  return {
    name: req.query.name as string,
    phoneNumber: req.query.phoneNumber as string,
    interestedProduct: req.query.interestedProduct as string,
    collectedById: req.query.collectedById as string,
    location: req.query.location as string,
    verificationStatus: req.query.verificationStatus as any,
    startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
    endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
    searchTerm: req.query.searchTerm as string,
  };
};

const exportCsv = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const filters = parseFilters(req);

  const workbook = await ExportService.exportCustomers(user, filters);

  // Convert Sheet to CSV string
  const csvContent = XLSX.utils.sheet_to_csv(workbook.Sheets["Customers"]);

  // Log activity
  await logActivity(req, {
    action: "CSV_EXPORT",
    module: "EXPORT",
    metadata: { filters },
  });

  res.setHeader("Content-Type", "text/csv");
  res.setHeader("Content-Disposition", "attachment; filename=customers_export.csv");
  res.status(200).send(csvContent);
});

const exportExcel = catchAsync(async (req: Request, res: Response) => {
  const user = req.user!;
  const filters = parseFilters(req);

  const workbook = await ExportService.exportCustomers(user, filters);

  // Convert workbook to Excel buffer
  const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });

  // Log activity
  await logActivity(req, {
    action: "EXCEL_EXPORT",
    module: "EXPORT",
    metadata: { filters },
  });

  res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  res.setHeader("Content-Disposition", "attachment; filename=customers_export.xlsx");
  res.status(200).send(buffer);
});

export const ExportController = {
  exportCsv,
  exportExcel,
};
