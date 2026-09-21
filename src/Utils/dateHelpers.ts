const oneDay = 60 * 60 * 24 * 1000;
export const oneSecond = 1000;

export function addOneDay(date: Date): Date {
  return new Date(date.getTime() + oneDay);
}

export function addSecondsToDate(date: Date, seconds: number): Date {
  return new Date(date.getTime() + oneSecond * seconds);
}

export function formatToPrestoDate(date: Date): string {
  const pad = (n: number) => n.toString().padStart(2, '0');

  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`;
}
