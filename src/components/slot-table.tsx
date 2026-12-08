"use client";

export type TableSlot = { professionalId: number; professionalName: string; start: string; label: string };

/**
 * Tabela de horários livres: uma linha por horário, uma coluna por profissional.
 * Célula com botão = livre; "—" = ocupado ou fora do expediente.
 */
export function SlotTable({
  slots,
  professionals,
  selected,
  onSelect,
}: {
  slots: TableSlot[];
  professionals: { id: number; name: string }[];
  selected?: { professionalId: number; start: string } | null;
  onSelect: (s: TableSlot) => void;
}) {
  const cols = professionals.filter((p) => slots.some((s) => s.professionalId === p.id));
  const times = [...new Set(slots.map((s) => s.label))].sort();
  const byKey = new Map(slots.map((s) => [`${s.professionalId}|${s.label}`, s]));
  const periods = [
    { name: "Manhã", list: times.filter((t) => t < "12:00") },
    { name: "Tarde", list: times.filter((t) => t >= "12:00" && t < "18:00") },
    { name: "Noite", list: times.filter((t) => t >= "18:00") },
  ].filter((p) => p.list.length);

  if (!slots.length) return <p className="text-sm text-stone-500">Sem horários livres neste dia.</p>;

  return (
    <div className="max-h-96 overflow-auto rounded-lg border border-stone-200">
      <table className="w-full border-collapse text-sm">
        <thead className="sticky top-0 z-10 bg-stone-50 text-xs text-stone-500">
          <tr>
            <th className="w-20 border-b border-stone-200 p-2 text-left">Horário</th>
            {cols.map((p) => (
              <th key={p.id} className="border-b border-stone-200 p-2 text-center font-medium text-stone-700">{p.name}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((per) => [
            <tr key={per.name}>
              <td colSpan={cols.length + 1} className="bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700">{per.name}</td>
            </tr>,
            ...per.list.map((t) => (
              <tr key={t} className="border-t border-stone-100">
                <td className="p-1.5 pl-2 font-medium tabular-nums">{t}</td>
                {cols.map((p) => {
                  const s = byKey.get(`${p.id}|${t}`);
                  const on = s && selected?.professionalId === s.professionalId && selected.start === s.start;
                  return (
                    <td key={p.id} className="p-1 text-center">
                      {s ? (
                        <button
                          type="button"
                          onClick={() => onSelect(s)}
                          className={`w-full rounded-md border px-2 py-1 tabular-nums ${on ? "border-brand-500 bg-brand-600 text-white" : "border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"}`}
                        >
                          {t}
                        </button>
                      ) : (
                        <span className="text-stone-300">—</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            )),
          ])}
        </tbody>
      </table>
    </div>
  );
}
