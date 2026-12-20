import { getDb } from "@/db";
import { getSettings, listServices } from "@/lib/booking";
import { StatusForm } from "@/components/status-form";
import { deleteServiceAction, saveServiceAction } from "../actions";

type Svc = Awaited<ReturnType<typeof listServices>>[number];

function ServiceForm({ svc }: { svc?: Svc }) {
  // categoria: lista das especialidades (Configurações), mas aceita outra
  return (
    <div className="flex flex-wrap items-end gap-2 border-b border-stone-100 pb-2 last:border-0">
    <StatusForm action={saveServiceAction} className="grid flex-1 items-end gap-2 md:grid-cols-[2fr_1.5fr_1fr_1fr_auto_3fr_auto_auto_auto]">
      <input type="hidden" name="id" value={svc?.id ?? ""} />
      <div>
        {!svc && <label className="label">Nome</label>}
        <input name="name" defaultValue={svc?.name} className="input" required placeholder="Ex.: Corte" />
      </div>
      <div>
        {!svc && <label className="label">Categoria</label>}
        <input name="category" list="categorias" defaultValue={svc?.category} className="input" placeholder="Ex.: Manicure" />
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
    </StatusForm>
    {svc && (
      <StatusForm action={deleteServiceAction} confirm={`Excluir o serviço "${svc.name}"?`} className="flex items-end gap-2">
        <input type="hidden" name="id" value={svc.id} />
        <button className="rounded-lg border border-red-200 px-3 py-1.5 text-sm text-red-600 hover:bg-red-50">Excluir</button>
      </StatusForm>
    )}
    </div>
  );
}

export default async function ServicosPage() {
  const db = await getDb();
  const services = await listServices(db, false);
  const st = await getSettings(db);
  const cats = [...new Set([...st.highlights.split("\n"), ...services.map((x) => x.category)].map((c) => c.trim()).filter(Boolean))];
  return (
    <div className="space-y-6">
      <datalist id="categorias">{cats.map((c) => <option key={c} value={c} />)}</datalist>
      <h1 className="text-xl font-semibold">Serviços</h1>
      <section className="card space-y-2">
        {services.map((svc) => <ServiceForm key={svc.id} svc={svc} />)}
        {!services.length && <p className="text-sm text-stone-400">Nenhum serviço ainda.</p>}
      </section>
      <section className="card">
        <h2 className="mb-3 font-semibold">Novo serviço</h2>
        <ServiceForm />
        <p className="mt-2 text-xs text-stone-500">A categoria agrupa os serviços na página de agendamento. Um serviço novo já fica disponível para todos os profissionais ativos. Ajuste em Profissionais.</p>
      </section>
    </div>
  );
}
