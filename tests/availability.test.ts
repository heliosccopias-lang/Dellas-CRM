import { describe, it, expect } from "vitest";
import { freeSlots } from "../src/lib/availability";
import { localToDate, fmtTime, localDateStr, parseLocalDateTime, addDays } from "../src/lib/time";

const working = [
  { weekday: 2, startMin: 9 * 60, endMin: 12 * 60 },
  { weekday: 2, startMin: 13 * 60, endMin: 15 * 60 },
];
const tuesday = "2026-12-08"; // terça
const past = new Date("2000-01-01T00:00:00Z");

describe("time", () => {
  it("converte horário local de Brasília", () => {
    expect(localToDate(tuesday, 9 * 60).toISOString()).toBe("2026-12-08T12:00:00.000Z");
    expect(fmtTime(new Date("2026-12-08T12:30:00Z"))).toBe("09:30");
    expect(localDateStr(new Date("2026-12-09T02:00:00Z"))).toBe("2026-12-08");
    expect(parseLocalDateTime("2026-12-08T14:15")?.toISOString()).toBe("2026-12-08T17:15:00.000Z");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("freeSlots", () => {
  it("respeita expediente e intervalo de almoço", () => {
    const s = freeSlots({ date: tuesday, durationMin: 60, stepMin: 30, working, busy: [], notBefore: past });
    expect(s.map(fmtTime)).toEqual(["09:00", "09:30", "10:00", "10:30", "11:00", "13:00", "13:30", "14:00"]);
  });

  it("não oferece nada em dia sem expediente", () => {
    expect(freeSlots({ date: "2026-12-07", durationMin: 30, stepMin: 30, working, busy: [], notBefore: past })).toEqual([]);
  });

  it("pula horários ocupados", () => {
    const busy = [{ start: localToDate(tuesday, 10 * 60), end: localToDate(tuesday, 11 * 60) }];
    const s = freeSlots({ date: tuesday, durationMin: 60, stepMin: 30, working, busy, notBefore: past });
    expect(s.map(fmtTime)).toEqual(["09:00", "11:00", "13:00", "13:30", "14:00"]);
  });

  it("respeita a antecedência mínima", () => {
    const s = freeSlots({
      date: tuesday, durationMin: 60, stepMin: 60, working, busy: [],
      notBefore: localToDate(tuesday, 10 * 60 + 1),
    });
    expect(s.map(fmtTime)).toEqual(["11:00", "13:00", "14:00"]);
  });
});
