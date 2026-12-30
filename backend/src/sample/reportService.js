import { Report } from "./reportModel.js";

const LATEST_COUNT = 20;

const toReportDto = (report) => ({
  id: report.id,
  location: report.location,
  temperature: report.temperature,
  note: report.note,
  createdAt: report.createdAt,
});

export async function saveReport(userId, input) {
  const report = await Report.create({ ...input, userId });
  return toReportDto(report);
}

export async function getLatestReports(userId) {
  const reports = await Report.find({ userId }).sort({ createdAt: -1 }).limit(LATEST_COUNT);
  return reports.map(toReportDto);
}
