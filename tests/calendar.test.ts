import { describe, it, expect } from "vitest";
import { dayStatuses, instagramLink, mapsLink, openingHoursSummary, whatsappLink } from "../src/lib/calendar";
import { localToDate } from "../src/lib/time";

// Ter a Sex 9–12 e 13–19, Sáb 9–13
const shifts = [2, 3, 4, 5].flatMap((weekday) => [
  { weekday, startMin: 540, endMin: 720 },
  { weekday, startMin: 780, endMin: 1140 },
]).concat([{ weekday: 6, startMin: 540, endMin: 780 }]);

const natal = { start: localToDate("2026-12-25", 0), end: localToDate("2026-12-26", 0), reason: "Natal" };

describe("dayStatuses", () => {
  it("fecha o feriado com o motivo e deixa os outros dias abertos", () => {
    const r = dayStatuses(["2026-12-24", "2026-12-25"], shifts, [natal]);
    expect(r[0]).toEqual({ date: "2026-12-24", closed: false, partial: false, reason: "" });
    expect(r[1]).toEqual({ date: "2026-12-25", closed: true, partial: false, reason: "Natal" });
  });

  it("dia sem expediente fica fechado sem motivo", () => {
    expect(dayStatuses(["2026-12-27"], shifts, [])[0]).toMatchObject({ closed: true, reason: "" }); // domingo
  });

  it("bloqueio só da tarde é horário reduzido; cobrindo o expediente todo, fechado", () => {
    const tarde = { start: localToDate("2026-12-31", 14 * 60), end: localToDate("2027-01-01", 0), reason: "Réveillon" };
    expect(dayStatuses(["2026-12-31"], shifts, [tarde])[0]).toMatchObject({ closed: false, partial: true, reason: "Réveillon" });
    const dois = [
      { start: localToDate("2026-12-31", 8 * 60), end: localToDate("2026-12-31", 13 * 60), reason: "A" },
      { start: localToDate("2026-12-31", 12 * 60), end: localToDate("2026-12-31", 20 * 60), reason: "B" },
    ];
    expect(dayStatuses(["2026-12-31"], shifts, dois)[0]).toMatchObject({ closed: true, reason: "A, B" });
  });
});

describe("contatos", () => {
  it("resume o horário de funcionamento", () => {
    expect(openingHoursSummary(shifts)).toBe("Ter a Sex, 9h às 19h · Sáb, 9h às 13h");
    expect(openingHoursSummary([{ weekday: 1, startMin: 570, endMin: 1080 }])).toBe("Seg, 9h30 às 18h");
  });
  it("monta os links", () => {
    expect(instagramLink("@dellas")).toEqual({ url: "https://instagram.com/dellas", handle: "@dellas" });
    expect(instagramLink("https://www.instagram.com/dellas/")?.handle).toBe("@dellas");
    expect(whatsappLink("(11) 98888-7777")).toBe("https://wa.me/5511988887777");
    expect(mapsLink("Rua A, 1", "")).toBe("https://www.google.com/maps/search/?api=1&query=Rua%20A%2C%201");
    expect(mapsLink("Rua A, 1", "https://maps.app.goo.gl/x")).toBe("https://maps.app.goo.gl/x");
  });
});
