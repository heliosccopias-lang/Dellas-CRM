import { localToDate, localWeekday } from "./time";

export interface Interval {
  start: Date;
  end: Date;
}

export interface DayInput {
  date: string; // YYYY-MM-DD local
  durationMin: number;
  stepMin: number;
  /** intervalos de trabalho do profissional (minutos do dia local) */
  working: { weekday: number; startMin: number; endMin: number }[];
  /** compromissos e folgas que bloqueiam */
  busy: Interval[];
  /** não oferece horários antes disto (agora + antecedência mínima) */
  notBefore: Date;
}

const overlaps = (a: Interval, b: Interval) => a.start < b.end && b.start < a.end;

/** Calcula os horários de início livres de um profissional em um dia. Função pura. */
export function freeSlots(input: DayInput): Date[] {
  const wd = localWeekday(input.date);
  const out: Date[] = [];
  const blocks = input.working
    .filter((w) => w.weekday === wd)
    .sort((a, b) => a.startMin - b.startMin);
  for (const w of blocks) {
    for (let m = w.startMin; m + input.durationMin <= w.endMin; m += input.stepMin) {
      const start = localToDate(input.date, m);
      const slot = { start, end: new Date(start.getTime() + input.durationMin * 60_000) };
      if (start < input.notBefore) continue;
      if (input.busy.some((b) => overlaps(slot, b))) continue;
      out.push(start);
    }
  }
  return out;
}

export { overlaps };
