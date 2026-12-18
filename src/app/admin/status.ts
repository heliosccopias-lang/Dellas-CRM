import type { AppointmentStatus } from "@/db/schema";

/** Nome e cor (selo) de cada status. */
export const STATUS: Record<AppointmentStatus, [string, string]> = {
  booked: ["Aguardando", "bg-amber-100 text-amber-800"],
  confirmed: ["Confirmado", "bg-emerald-100 text-emerald-800"],
  done: ["Atendido", "bg-stone-200 text-stone-700"],
  no_show: ["Faltou", "bg-red-100 text-red-700"],
  cancelled: ["Cancelado", "bg-stone-100 text-stone-400 line-through"],
};

/** Cor do bloco na grade da agenda. */
export const BLOCK_COLORS: Record<AppointmentStatus, string> = {
  booked: "border-amber-500 bg-amber-50 text-amber-950",
  confirmed: "border-emerald-600 bg-emerald-50 text-emerald-950",
  done: "border-stone-400 bg-stone-100 text-stone-600",
  no_show: "border-red-500 bg-red-50 text-red-900",
  cancelled: "border-stone-300 bg-white/80 text-stone-400 line-through opacity-70",
};

export const SOURCE: Record<string, string> = { whatsapp: "WhatsApp", web: "Site", admin: "Painel" };
