import {
  academicUnits,
  departments,
  lecturers,
} from "@/data/demo-data";

export function getUnitName(unitId: string) {
  return academicUnits.find((unit) => unit.id === unitId)?.name ?? "Unknown unit";
}

export function getUnitCode(unitId: string) {
  return academicUnits.find((unit) => unit.id === unitId)?.code ?? "—";
}

export function getDepartmentName(departmentId: string) {
  return departments.find((department) => department.id === departmentId)?.name ?? "Unknown department";
}

export function getLecturerName(lecturerId: string) {
  return lecturers.find((lecturer) => lecturer.id === lecturerId)?.name ?? "Unassigned";
}

export function formatDemoDate(date: string) {
  const dateValue = new Date(
    date.length === 10 ? `${date}T00:00:00Z` : date,
  );
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(dateValue);
}
