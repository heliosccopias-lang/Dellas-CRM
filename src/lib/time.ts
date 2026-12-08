/**
 * Horário do salão. O Brasil (Brasília) não tem horário de verão desde 2019,
 * então usamos um deslocamento fixo, configurável por BUSINESS_UTC_OFFSET_MIN.
 */
export const OFFSET_MIN = Number(process.env.BUSINESS_UTC_OFFSET_MIN ?? -180);

const pad = (n: number) => String(n).padStart(2, "0");

/** "YYYY-MM-DD" + minutos do dia (horário local) -> instante UTC */
export function localToDate(date: string, minutes: number): Date {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d, 0, minutes - OFFSET_MIN));
}

/** "YYYY-MM-DDTHH:MM" local -> Date */
export function parseLocalDateTime(s: string): Date | null {
  const m = /^(\d{4}-\d{2}-\d{2})[T ](\d{1,2}):(\d{2})/.exec(s.trim());
  if (!m) return null;
  return localToDate(m[1], Number(m[2]) * 60 + Number(m[3]));
}

function shifted(d: Date) {
  return new Date(d.getTime() + OFFSET_MIN * 60_000);
}

export function localDateStr(d: Date): string {
  const x = shifted(d);
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
}

export function localMinutes(d: Date): number {
  const x = shifted(d);
  return x.getUTCHours() * 60 + x.getUTCMinutes();
}

export function localWeekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const x = new Date(Date.UTC(y, m - 1, d + n));
  return `${x.getUTCFullYear()}-${pad(x.getUTCMonth() + 1)}-${pad(x.getUTCDate())}`;
}

export function hhmm(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function fmtTime(d: Date): string {
  return hhmm(localMinutes(d));
}

export function localIso(d: Date): string {
  return `${localDateStr(d)}T${fmtTime(d)}`;
}

const WEEKDAYS = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
export const weekdayName = (wd: number) => WEEKDAYS[wd];

export function fmtDateLong(date: string): string {
  const [, m, d] = date.split("-");
  return `${weekdayName(localWeekday(date))}, ${d}/${m}`;
}

export function fmtDateTime(d: Date): string {
  return `${fmtDateLong(localDateStr(d))} às ${fmtTime(d)}`;
}

export function fmtMoney(cents: number): string {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function parseHHMM(s: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(s.trim());
  if (!m) return null;
  const v = Number(m[1]) * 60 + Number(m[2]);
  return v >= 0 && v <= 24 * 60 ? v : null;
}
