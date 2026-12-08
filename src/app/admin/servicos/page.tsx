import { getDb } from "@/db";
import { listServices } from "@/lib/booking";
import { saveServiceAction } from "../actions";

type Svc = Awaited<ReturnType<typeof listServices>>[number];

function ServiceForm({ svc }: { svc?: Svc }) {
  return (
    <form action={saveServiceAction} className="grid items-end gap-2 md:grid-cols-[2fr_1fr_1fr_auto_3fr_auto_auto]">
      <input type="hidden" name="id" value={svc?.id ?? ""} />
      <div>
        {!svc && <label className="label">Nome</label>}
        <input name="name" defaultValue={svc?.name} className="input" required placeholder="Ex.: Corte" />
      </div>
      <div>
        {!svc && <label className="label">Duração (min)</label>}
        <input name="durationMin" type="number" min={5} step={5} defaultValue={svc?.durationMin ?? 30} className="input" />
      </div>
      <div>
        {!svc && <label className="label">Preço (R$)</label>}
        <input name="price" inputMode="decimal" defaultValue={svc ? (svc.priceCents / 100).toFixed(2) : ""} className="input" />
      </div>
      <label className="flex items-center gap-1 pb-2 text-xs">
        <input type="checkbox" name="priceFrom" defaultChecked={svc?.priceFrom} /> a partir de
      </label>
      <div>
        {!svc && <label className="label">Descrição (a IA usa)</label>}
        <input name="description" defaultValue={svc?.description} className="input" />
      </div>
      <label className="flex items-center gap-1 pb-2 text-xs">
        <input type="checkbox" name="active" defaultChecked={svc ? svc.active : true} /> ativo
      </label>
      <button className={svc ? "btn-ghost" : "btn"}>{svc ? "Salvar" : "Adicionar"}</button>
    </form>
  );
}

export default async function ServicosPage() {
  const db = await getDb();
  const services = await listServices(db, false);
  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">Serviços</h1>
      <section className="card space-y-2">
        {services.map((svc) => <ServiceForm key={svc.id} svc={svc} />)}
        {!services.length && <p className="text-sm text-stone-400">Nenhum serviço ainda.</p>}
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Novo serviço</h2>
        <ServiceForm />
        <p className="mt-2 text-xs text-stone-500">Um serviço novo já fica disponível para todos os profissionais ativos. Ajuste em Profissionais.</p>
      </section>
    </div>
  );
}
