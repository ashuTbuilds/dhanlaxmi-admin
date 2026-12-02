/**
 * Integer-paise money formatting (Indian grouping) and DD/MM/YYYY date formatting.
 * Zero floating-point arithmetic is used on stored ledger amounts.
 */

const inrIntegerFormatter = new Intl.NumberFormat("en-IN", {
  maximumFractionDigits: 0,
});

/** Format an integer paise amount as Rs / INR in Indian numbering (e.g. Rs 1,00,000.00). */
export function formatPaiseToInr(paise: number | null | undefined, includeZeroDecimals = false): string {
  if (paise === null || paise === undefined || !Number.isFinite(paise)) {
    return "—";
  }

  const wholePaise = Math.trunc(paise);
  const sign = wholePaise < 0 ? "-" : "";
  const absPaise = Math.abs(wholePaise);
  const rupees = Math.floor(absPaise / 100);
  const remPaise = absPaise % 100;

  const formattedRupees = inrIntegerFormatter.format(rupees);
  if (remPaise === 0 && !includeZeroDecimals) {
    return `${sign}₹${formattedRupees}`;
  }
  const paiseStr = String(remPaise).padStart(2, "0");
  return `${sign}₹${formattedRupees}.${paiseStr}`;
}

/** Format a whole integer count with Indian grouping. */
export function formatCountIN(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return inrIntegerFormatter.format(Math.trunc(value));
}

/** Format an ISO timestamp or Date as DD/MM/YYYY in Asia/Kolkata. */
export function formatDateDDMMYYYY(input: string | Date | null | undefined): string {
  if (!input) return "—";
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "—";

  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).formatToParts(date);

  const day = parts.find((p) => p.type === "day")?.value ?? "00";
  const month = parts.find((p) => p.type === "month")?.value ?? "00";
  const year = parts.find((p) => p.type === "year")?.value ?? "0000";
  return `${day}/${month}/${year}`;
}
