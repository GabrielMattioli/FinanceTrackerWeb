const pad2 = (value: number) => String(value).padStart(2, '0');

/** 'YYYY-MM' */
export function toMonthKey(year: number, month: number): string {
  return `${year}-${pad2(month)}`;
}

/** First and last day ('YYYY-MM-DD') of a 1-based month. */
export function monthRange(year: number, month: number): { start: string; end: string } {
  const daysInMonth = new Date(year, month, 0).getDate();
  const key = toMonthKey(year, month);
  return { start: `${key}-01`, end: `${key}-${pad2(daysInMonth)}` };
}

export function previousMonth(year: number, month: number): { year: number; month: number } {
  return month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
}

export function isSameMonth(year: number, month: number, date: Date = new Date()): boolean {
  return date.getFullYear() === year && date.getMonth() + 1 === month;
}
