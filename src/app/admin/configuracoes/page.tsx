import { getDb } from "@/db";
import { getSettings } from "@/lib/booking";
import { aiConfigured } from "@/lib/ai";
import { provider } from "@/lib/whatsapp";
import { SettingsForm } from "./settings-form";

export default async function ConfigPage() {
  const db = await getDb();
  const st = await getSettings(db);
  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">Configurações</h1>
      <div className="grid gap-3 md:grid-cols-3">
        <Status ok={provider() !== "test"} label={`WhatsApp${provider() === "evolution" ? " (Evolution API)" : provider() === "meta" ? " (API oficial)" : ""}`} hint="EVOLUTION_API_URL, EVOLUTION_API_KEY e EVOLUTION_INSTANCE" />
        <Status ok={aiConfigured()} label="Inteligência artificial" hint="ANTHROPIC_API_KEY" />
        <Status ok={Boolean(process.env.CRON_SECRET)} label="Lembretes automáticos" hint="CRON_SECRET + agendador a cada 15 min" />
      </div>
      <SettingsForm st={st} />
    </div>
  );
}

function Status({ ok, label, hint }: { ok: boolean; label: string; hint: string }) {
  return (
    <div className="card">
      <div className="flex items-center gap-2 font-medium">
        <span className={`h-2.5 w-2.5 rounded-full ${ok ? "bg-emerald-500" : "bg-amber-400"}`} />
        {label}
      </div>
      <div className="mt-1 text-xs text-stone-500">{ok ? "Configurado" : `Modo de teste. Configure ${hint}.`}</div>
    </div>
  );
}
