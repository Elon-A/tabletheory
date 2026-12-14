/** ISO weekdays: 1 = Monday … 7 = Sunday. */
export const WEEKDAYS = [
  { value: 1, short: "Mon" },
  { value: 2, short: "Tue" },
  { value: 3, short: "Wed" },
  { value: 4, short: "Thu" },
  { value: 5, short: "Fri" },
  { value: 6, short: "Sat" },
  { value: 7, short: "Sun" },
] as const;

export function weekdayNames(days: number[]) {
  const sorted = [...days].sort();
  if (sorted.join(",") === "1,2,3,4,5") return "Weekdays";
  if (sorted.length === 7) return "Every day";
  return sorted
    .map((d) => WEEKDAYS.find((w) => w.value === d)?.short ?? d)
    .join(", ");
}
