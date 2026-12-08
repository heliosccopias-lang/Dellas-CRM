# Prompt para o Claude Code — Agenda Fit CRM · CRM Comercial 360º para prospecção de gráficas (layout do protótipo + estilo da referência)

> **Antes de colar:** salve a imagem de referência visual em `docs/referencia-estilo.png` na raiz do projeto (o Claude Code consegue ler imagens). O nome do sistema já está preenchido: **Agenda Fit CRM**.

---

## REGRA MAIS IMPORTANTE — LEIA PRIMEIRO

Este projeto tem **duas fontes** e cada uma tem um papel diferente. Não misture:

| Fonte | Use para | NUNCA use para |
|---|---|---|
| **Especificação de layout deste prompt** (baseada no protótipo aprovado) | Estrutura das telas, menu lateral, topbar, posição de cada bloco, módulos, funcionalidades, fluxos, modais, campos e dados | — |
| **Imagem de referência** (`docs/referencia-estilo.png`) | **Somente** cores, acabamento visual e "cara moderna": raios de borda, botões em pílula, cards translúcidos, gradiente de fundo, tipografia, padrão hachurado, sombras, ícones circulares | Layout, navegação, disposição de blocos, quantidade de colunas, painéis, abas ou qualquer estrutura de tela |

- O **layout é sempre o do protótipo**: menu lateral à esquerda, topbar no alto, conteúdo em cards à direita, exatamente como descrito abaixo.
- A imagem de referência **não muda a estrutura de nenhuma tela**. Se a imagem tiver navegação no topo, painéis mestre-detalhe, abas em entalhe ou qualquer outra organização, **ignore** essa organização e aplique apenas o estilo visual dela sobre o layout do protótipo.
- Se a pessoa trocar a imagem de referência no futuro, o procedimento é o mesmo: extrair só cores e estilo, manter o layout.

Antes de escrever código, abra a imagem e liste para mim **apenas** os elementos de estilo que vai aproveitar (cores, raios, efeitos, tipografia). Não descreva o layout dela.

---

## CONTEXTO

Você vai construir o **Agenda Fit CRM**, o CRM comercial 360º da empresa que vende o **Agenda Fit**, um **sistema (SaaS) de agendamento e cobrança**, para **gráficas** (gráficas rápidas, gráficas offset/digitais, comunicação visual, copiadoras e gráficas de etiquetas/rótulos) em **São Caetano do Sul, São Paulo (capital) e Grande ABC** (Santo André, São Bernardo do Campo, São Caetano do Sul, Diadema, Mauá, Ribeirão Pires e Rio Grande da Serra).

- **Quem decide a compra:** o **dono** da gráfica ou o **gerente da unidade**.
- **Planos vendidos:** **Básico**, **Profissional** e **Rede** (cobrança mensal recorrente).
- **Ticket médio:** **R$ 400 por mês** por cliente.
- **Etapas do funil:** **Contato → Visita → Proposta → Fechado** (Ganho ou Perdido).

Ciclo coberto: **prospecção (Google Maps + dossiê de IA) → funil de vendas (contato, visita, proposta, fechado) → proposta e assinatura → assinatura ativa, implantação e pós-venda → chamados de suporte → gestão da equipe comercial**.

Valores de oportunidades, propostas e assinaturas são **recorrentes (R$/mês)**. Sempre mostre o sufixo "/mês" e, onde fizer sentido, o valor anual equivalente (×12) em texto menor.

---

## STACK

- React 18 + Vite + TypeScript (strict)
- Tailwind CSS v4 com design tokens em CSS variables
- `lucide-react` para ícones
- `@dnd-kit/core` + `@dnd-kit/sortable` para drag-and-drop no Kanban
- `react-router-dom` para rotas
- Zustand com persistência em `localStorage` (sem backend nesta fase)
- Camada de IA isolada em `src/services/ai.ts`, com interface pronta para trocar o mock por uma API real (Claude ou Gemini). Nesta fase, retorna dados simulados com delay de 1–2 s e estado "Gerando dossiê…".

---

## ESTILO VISUAL — AZUL & BRANCO (extraído da imagem de referência)

### Paleta (tokens obrigatórios em `src/styles/tokens.css`)

| Token | Hex | Uso |
|---|---|---|
| `--bg-gradient-from` | `#E8F1FF` | Fundo da área de conteúdo (gradiente azul bem suave) |
| `--bg-gradient-to` | `#F8FAFF` | Fundo (base do gradiente) |
| `--surface` | `rgba(255,255,255,0.78)` | Cards translúcidos com `backdrop-blur` |
| `--surface-solid` | `#FFFFFF` | Sidebar, topbar, modais |
| `--surface-muted` | `#F1F5FC` | Inputs, áreas internas de card, pills de filtro |
| `--border` | `#DCE6F7` | Bordas suaves |
| `--navy-950` | `#0A1A3A` | Superfícies escuras de contraste: cabeçalho de modais, botões secundários escuros, tooltips |
| `--navy-800` | `#132A5C` | Hover de superfícies escuras |
| `--blue-600` | `#2F6BFF` | **Cor de destaque**: botão primário, item ativo do menu, aba ativa, links, badges "IA" |
| `--blue-700` | `#1F55E0` | Hover do primário |
| `--blue-300` | `#9CC0FF` | Listras hachuradas, barras de progresso secundárias |
| `--blue-100` | `#DCE8FF` | Fundo de ícones dos KPIs, chips |
| `--blue-50` | `#EEF4FF` | Item ativo do menu (fundo), badges claros |
| `--steel-500` | `#4F72B8` | Valores monetários, ícones de destaque, gráficos |
| `--text-strong` | `#0B1530` | Títulos |
| `--text` | `#33415C` | Texto corrido |
| `--text-muted` | `#7A879E` | Labels e legendas |
| `--danger` | `#E5484D` | Somente alertas críticos (SLA estourado, perda, sobrecarga, cobrança em atraso) |
| `--warning` | `#F5A524` | Somente avisos (fim de fidelidade próximo, prioridade média) |

Regras de cor:
- A interface é **azul e branca**. Onde o protótipo usava verde (botões, item ativo, badges, valores, "Ativo", "Ganho"), use os tons de azul acima.
- As cores por etapa do funil viram uma **escala de azuis** (do mais claro ao mais forte conforme a etapa avança: Contato → Visita → Proposta → Fechado/Ganho). Vermelho fica só para "Perdido/Descartado" e alertas; âmbar só para avisos.
- Nada de verde na interface.

### Acabamento moderno (o que copiar da referência)
- **Raios grandes:** cards e modais `24px`; cards internos `18px`; botões, inputs, selects, chips e badges **sempre em pílula** (`9999px`).
- **Botões de ícone circulares** (40 px), fundo branco e borda `--border` — use no toggle da sidebar, no sino, nos botões de fechar e nas ações de linha.
- **Cards translúcidos** com `backdrop-blur(12px)` sobre o fundo em gradiente; sombra quase invisível (`0 1px 2px rgba(10,26,58,.04)`).
- **Tipografia:** fonte **Manrope** (300–700). Título de página 32–36 px peso 600 com `letter-spacing: -0.02em`. Números de KPI 32–36 px peso 600, com prefixo `R$` menor e em `--text-muted`, e unidades ("dias", "/mês") em peso 300.
- **Padrão hachurado** (listras diagonais 45°) como utilitário `.hatch`: barras de capacidade e de progresso, chips de status "Rascunho", colunas vazias do Kanban e cards vazios de "adicionar".
- **Pilhas de avatares** sobrepostos (−8 px) onde houver lista de responsáveis.
- Contraste claro/escuro: use `--navy-950` em pontos de destaque (cabeçalho da Ficha 360º da gráfica, cabeçalho do modal de oportunidade, tooltip, badge do contador de filtros).
- Transições de 150–200 ms; hover em cards eleva 1 px.

---

## LAYOUT — IGUAL AO PROTÓTIPO (não alterar a estrutura)

### Estrutura da aplicação
```
┌──────────────┬───────────────────────────────────────────────────────┐
│              │ TOPBAR                                                 │
│   SIDEBAR    ├───────────────────────────────────────────────────────┤
│   (fixa,     │ Card de cabeçalho da página                           │
│   ~256 px)   │ Linha de cards de KPI                                 │
│              │ Conteúdo do módulo (cards, tabelas, Kanban)           │
└──────────────┴───────────────────────────────────────────────────────┘
```

### Sidebar (menu lateral fixo à esquerda, recolhível)
- Topo: logo + nome **Agenda Fit CRM** e botão `‹` para recolher (no modo recolhido mostra só os ícones, com tooltip).
- Campo **"Buscar no menu…"** que filtra os itens.
- Itens agrupados em seções com título em caixa-alta pequena e seta para expandir/recolher a seção:
  - **PRINCIPAL:** Painel de Controle
  - **COMERCIAL & PROSPECÇÃO:** Prospecção (badge "IA"), CRM / Funil, Gráficas & Contas, Propostas
  - **ASSINATURAS & SUPORTE:** Assinaturas & Pós-Venda, Chamados de Suporte
  - **GESTÃO & RELATÓRIOS:** Gestão de Vendas, Atividades Comerciais
  - **SISTEMA:** Configurações
- Deixe a seção **COMERCIAL & PROSPECÇÃO** pronta para receber depois o item **"Google Maps Scraper"** (ele será criado pelo prompt `02-google-maps-adaptado.md`; **não** construa essa página agora).
- Item ativo: fundo `--blue-50`, texto e ícone `--blue-600` e barra vertical de 3 px à esquerda em `--blue-600`.
- Rodapé fixo: linha "Agenda Fit · Agendamento & Cobrança para gráficas" e card do usuário (avatar com iniciais, nome, cargo em azul, botão de sair).

### Topbar
Da esquerda para a direita: botão circular de abrir/fechar a sidebar · busca global "Buscar gráfica, CNPJ, cidade, bairro ou proposta…" (abre também com `Ctrl/⌘+K`) · botão primário **"+ CRIAR"** com menu **Ações rápidas** (Nova Oportunidade, Novo Prospect (IA), Nova Assinatura, Abrir Chamado de Suporte) · seletor de **Unidade** (rótulo "UNIDADE" + nome da unidade + ícone) · sino com ponto de notificação · avatar com nome e cargo.

### Padrão de cada página
1. **Card de cabeçalho:** badge em pílula caixa-alta (ex.: "FUNIL COMERCIAL · GRÁFICAS") + texto auxiliar "• Grande ABC & São Paulo", título H1, subtítulo; à direita, as ações da página (botões e toggles).
2. **Linha de KPIs:** 4 ou 5 cards com label caixa-alta, ícone em círculo colorido, valor grande e legenda colorida embaixo.
3. **Conteúdo** do módulo.

Modais e formulários seguem o protótipo (modal centralizado sobre fundo escurecido com blur).

---

## TELAS E FUNCIONALIDADES (iguais ao protótipo)

### 0. Login
Tela dividida em duas colunas. Esquerda: logo, badge "GESTÃO COMERCIAL 360º · GRÁFICAS", título "Agenda organizada, / COBRANÇA EM DIA", texto de proposta de valor (o Agenda Fit tira os pedidos, prazos de entrega e cobranças da gráfica do caderno e do WhatsApp), 4 cards de pilares (1. Prospecção com IA + Google Maps, 2. Funil de Visitas, 3. Propostas por Plano, 4. Implantação & Suporte), linha de selos (Agendamento · Cobrança recorrente · Lembretes automáticos — texto editável em Configurações) e rodapé. Direita: "Acesso ao Sistema", e-mail corporativo, senha com botão de mostrar, "Manter conectado", "Esqueci minha senha", botão "Entrar no sistema →" e seletor **Unidade de operação (multi-tenant)** com texto "Operando como …". Credenciais de demonstração já preenchidas.

### 1. Painel de Controle
- Cabeçalho: badge com a unidade, "Bom dia, {nome}", subtítulo, botão "Nova Prospecção com IA".
- 5 KPIs: Gráficas na carteira (+6 nesta semana) · Visitas marcadas (2 hoje) · Propostas em aberto (R$ X/mês em pipeline) · Fechamentos no mês (R$ X/mês de MRR novo) · Fidelidade a vencer (destaque de aviso, ex.: "Gráfica Ponto Certo / Rede PrintMais ABC").
- Coluna principal: **Funil consolidado · Ciclo comercial de gráficas** ("Ver funil completo ›") com 5 blocos: Dossiê pronto · Contato · Visita · Proposta · Fechado/Ganho. Abaixo, **Alertas da operação** (3 alertas, cada um com ícone, título, descrição e botão), por exemplo: "Assinatura com cobrança em atraso" → "Ver Pós-Venda"; "12 gráficas do Google Maps sem primeiro contato há 7 dias" → "Abrir Prospecção"; "3 propostas paradas há mais de 10 dias" → "Ver Funil CRM".
- Coluna lateral: **Atividades comerciais** ("Ver todas") com cards de título (ex.: "Visita — demonstração do Agenda Fit"), gráfica, prioridade (ALTA/MÉDIA) e horário; card informativo no fim ("Dica: visitas presenciais no ABC convertem mais — agrupe visitas por cidade").

### 2. Prospecção (IA)
- Cabeçalho: badge "PROSPECÇÃO INTELIGENTE COM IA", título "Prospecção de Gráficas", botão "+ Novo Prospect".
- 4 KPIs: Planos ativos no catálogo · ICPs por plano · Dossiês gerados no mês · Conversão de contato em visita.
- Abas em pílula: **Pipeline de Prospecção (contador)** · **Planos & Produtos (contador)** · **ICP por Plano (badge IA)**.
- Pipeline em 4 colunas: 1. Dossiê pronto · 2. Em contato · 3. Visita marcada · 4. Descartado (bolinha colorida + contador). Card: chip do plano sugerido, % de ICP, nome da gráfica, bairro · cidade/UF, chip de origem (ex.: "Google Maps" com a nota ★ 4,6), resumo truncado, "Contato:" dono ou gerente da unidade, valor estimado em R$/mês, botões "Ver Dossiê IA" e "Visita".
- **Modal Dossiê IA:** avatar com iniciais, badge "DOSSIÊ IA" + "% ICP Match", nome da gráfica; blocos **Perfil da gráfica** (tipo de gráfica, serviços, porte, nº de unidades, nota e avaliações no Google, site/Instagram) · **Dores & desafios da operação** (destaque de alerta — ex.: pedidos e prazos controlados no caderno ou no WhatsApp, retiradas e entregas esquecidas, agenda de instalação de comunicação visual desorganizada, cobrança manual e inadimplência de clientes PJ) · **Pitch recomendado** (destaque azul — plano sugerido e por quê) · **Decisor & contatos** (dono ou gerente da unidade, telefone público da empresa, e-mail, endereço e cidade). Rodapé: "Fechar" e "Marcar Visita & Avançar CRM" (cria oportunidade no funil na etapa **Visita**).
- Planos & Produtos: catálogo dos planos Básico, Profissional e Rede. ICP por Plano: critérios de perfil ideal de cada plano.

### 3. CRM / Funil
- Cabeçalho: badge "FUNIL COMERCIAL · GRÁFICAS", título "CRM de Vendas — Agenda Fit", toggle **Kanban / Visão Lista**, botão "+ Nova Oportunidade".
- 4 KPIs: Total de oportunidades · Valor potencial (R$/mês) · Taxa de conversão · Em proposta.
- Barra de busca "Buscar por código (OPT-…), gráfica, plano ou vendedor…" + "Exibindo X de Y registros".
- Kanban com rolagem horizontal, com as etapas do funil: **Contato · Visita · Proposta · Fechado (Ganho) · Fechado (Perdido)**, cada coluna com contador e total em R$/mês. Card: código `OPT-xxx`, badge "Dossiê IA", nome da gráfica, plano, bloco com Valor (R$/mês) e "% Prob.", avatar e nome do responsável, data, botão "Ver Detalhes & Proposta". Drag-and-drop entre colunas.
- **Modal da oportunidade:** código + tipo de gráfica, nome, plano, valor em destaque (R$/mês e anual); abas **1. Resumo** (seletor visual de etapa com as 5 etapas, contato do cliente — dono ou gerente —, responsável & fechamento com previsão e probabilidade, data e endereço da visita) · **2. Dossiê IA** · **3. Proposta & Assinatura** (proposta comercial gerada, plano, nº de unidades, valor mensal, validade, status "Rascunho pronto", escopo — módulos de agendamento e cobrança, implantação e treinamento —, condições de pagamento, botão "Enviar para assinatura eletrônica") · **4. Histórico**.
- **Regra:** mover para "Fechado (Ganho)" cria automaticamente uma **assinatura** em Assinaturas & Pós-Venda e mostra um aviso.
- "Propostas" no menu abre esta mesma visão filtrada por oportunidades com proposta.

### 4. Gráficas & Contas
- Cabeçalho: badge "GESTÃO UNIFICADA DE GRÁFICAS", título "Gráficas & Contas", botão "+ Nova Gráfica".
- Barra de filtros: busca (gráfica, CNPJ, contato, bairro ou cidade), Status, Origem, Tipo de gráfica, Cidade, Consultor.
- Tabela: Cliente (nome, CNPJ, tipo de gráfica) · Contato principal (nome, cargo Dono/Gerente, telefone, e-mail) · Local/Origem (bairro · cidade + chip de origem; nota ★ do Google quando houver) · Vendedor (avatar) · Status · Ações (botão "Ficha 360º").
- **Modal Ficha 360º:** cabeçalho escuro (`--navy-950`) com badge "FICHA 360º DA GRÁFICA", nome, CNPJ, tipo de gráfica, nº de unidades, cidade, contato principal, cargo, telefone/WhatsApp/e-mail, site, Instagram e link do Google Maps, e botões "+ Nova Oportunidade" e "+ Nova Assinatura"; abas Resumo · Prospecção (IA) · Oportunidades · Propostas · Assinatura · Suporte · Atividades · Histórico. O Resumo mostra Oportunidade em aberto, Assinatura ativa & recorrência (código ASS, plano, valor/mês, início, fim da fidelidade) e Atividades recentes & histórico.

### 5. Assinaturas & Pós-Venda
- Cabeçalho: badge "PÓS-VENDA · IMPLANTAÇÃO, RETENÇÃO & SUPORTE", título "Assinaturas & Pós-Venda", toggle **Assinaturas (contador) / Chamados (contador)**.
- Banner: "Integração automática — assinaturas são ativadas no Pós-Venda assim que a oportunidade é marcada como Ganha no CRM".
- 4 KPIs: Assinaturas ativas · MRR (receita mensal recorrente) · Fidelidade vence em 30 dias · Chamados em aberto.
- Busca + filtro de status + botão "+ Nova Assinatura".
- Tabela: Gráfica (+ código ASS e tipo de gráfica) · Plano · Valor mensal · Fim da fidelidade (com chip "Vence em 30 dias") · Status (Ativa / Em implantação / Em renovação / Chamado aberto) · Ações ("+ Abrir Chamado").

### 6. Chamados de Suporte
Mesma tela de Pós-Venda com o toggle em **Chamados**: lista com título (ex.: "Lembrete de retirada não enviado", "Dúvida na emissão de cobrança", "Treinamento de nova atendente"), gráfica, assinatura, prioridade, horas em aberto (destaque acima de 48 h), responsável e status.

### 7. Gestão de Vendas
- Cabeçalho: badge "EXCLUSIVO GESTOR COMERCIAL", título "Painel de Gestão Comercial", filtros Período · Consultores · Planos · Cidade.
- 4 KPIs: Contato → Visita · Funil → Fechamento · Tempo médio até a visita (meta de SLA) · MRR total em carteira.
- **Carga de trabalho por consultor** (selo "Destaque em vermelho = sobrecarregado"): cards com avatar, nome, cargo, nº de oportunidades, pipeline em R$/mês e barra de capacidade; acima de 100% o card fica em alerta com link "Reatribuir leads".
- **Funil consolidado do ciclo comercial**: Dossiês IA gerados → Contatos feitos → Visitas realizadas → Propostas enviadas → Fechado/Ganho → Assinaturas ativas, com quantidade e % por etapa.
- **Comparativo de eficiência entre consultores** (selo com média da equipe): cards com selo (Fora da curva / Desempenho consistente / Carga crítica / Baixa conversão), taxa de conversão, MRR fechado, taxa de perda, gargalo/motivo de perda (ex.: "preço", "já usa planilha", "dono sem tempo para a visita") e botão "Oferecer apoio na visita" quando aplicável.
- **Diagnóstico IA** por consultor com ações (Agendar visita acompanhada, Enviar treinamento, Reatribuir leads, Alerta de SLA).
- **Gargalos identificados no ciclo comercial** (contador de gargalos ativos): prospecção, vendas/CRM e pós-venda, cada um com descrição e botão de ação.

### 8. Atividades Comerciais
Lista de ligações, visitas, follow-ups e tarefas com prioridade, data/hora, gráfica, cidade e status, com filtros por consultor, cidade e período.

### 9. Configurações
Dados da unidade, equipe e papéis, etapas do funil (Contato, Visita, Proposta, Fechado), catálogo de planos (Básico, Profissional, Rede) com preço mensal, ICPs por plano, tipos de gráfica, cidades atendidas, notificações e botão "Restaurar dados de exemplo".

---

## MODELO DE DADOS (`src/types.ts`)

```ts
type NavigationTab = 'dashboard' | 'prospecting' | 'crm_pipeline' | 'clients' | 'proposals'
  | 'post_sales' | 'tickets' | 'management' | 'activities' | 'settings';

type PrintShopType = 'grafica_rapida' | 'offset_digital' | 'comunicacao_visual' | 'copiadora' | 'etiquetas_rotulos';
type PlanId = 'basico' | 'profissional' | 'rede';
type LeadOrigin = 'google_maps' | 'indicacao' | 'site' | 'porta_a_porta' | 'evento';

interface Tenant { id; name; segment; location; salesRepsCount; logoUrl? }
interface SalesRep { id; name; email; avatarUrl; role; dealsWon; mrrClosed; targetMonthlyMrr; conversionRate; capacity }
interface Plan { id: PlanId; name; description; monthlyPrice; features: string[] }
interface ICP { id; planId: PlanId; criteria: string[] }
interface Contact { name; role: 'Dono' | 'Gerente da unidade' | string; phone; whatsapp?; email }
interface PrintShop { id; name; cnpj; type: PrintShopType; units; city; neighborhood; state; address;
  website?; instagram?; googleMapsUrl?; googleRating?; googleReviews?;
  origin: LeadOrigin; ownerId; status; mainContact: Contact }
interface ProspectDossier { id; printShopId; suggestedPlanId: PlanId; icpScore;
  stage: 'dossier_ready'|'contacting'|'visit_scheduled'|'discarded';
  profile; pains: string[]; pitch; decisionMaker: Contact; estimatedMonthlyValue; createdAt }
interface Opportunity { id /* OPT-101 */; printShopId; planId: PlanId; monthlyValue; probability; ownerId; expectedClose;
  visitAt?; stage: 'contact'|'visit'|'proposal'|'won'|'lost'; lostReason?; dossierId?; proposalId?; history: HistoryEntry[] }
interface Proposal { id; opportunityId; planId: PlanId; units; scope; monthlyValue; paymentTerms; validityDays;
  status: 'draft'|'sent'|'signing'|'signed'|'expired' }
interface Subscription { id /* ASS-2026-042 */; printShopId; planId: PlanId; monthlyValue; startDate; commitmentEndDate;
  status: 'active'|'onboarding'|'renewing'|'ticket_open' }
interface Ticket { id; subscriptionId; printShopId; title; priority; openedAt; ownerId; status }
interface Activity { id; title; type: 'ligacao'|'visita'|'follow_up'|'tarefa'; printShopId; ownerId; dueAt;
  priority: 'high'|'medium'|'low'; done }
```

KPIs, totais de coluna e funis devem ser **calculados a partir dos dados** (selectors), nunca fixos no JSX.

---

## DADOS DE EXEMPLO (`src/data/seed.ts`)

> Todas as gráficas e pessoas abaixo são **fictícias** (dados de demonstração). Não use nomes de gráficas reais nem invente pessoas para empresas reais.

- **Unidade:** "Grande ABC & São Paulo — São Caetano do Sul/SP", 6 consultores.
- **Planos:** **Básico** — R$ 249/mês (1 unidade, agenda de pedidos e entregas, lembretes por WhatsApp, cobrança por Pix/boleto) · **Profissional** — R$ 399/mês (tudo do Básico + cobrança recorrente de clientes PJ, controle de inadimplência, agenda de instalação/equipe externa, relatórios) · **Rede** — R$ 349/mês por unidade, a partir de 3 unidades (tudo do Profissional + painel consolidado multiunidade).
- **ICP por plano:** Básico → gráfica rápida ou copiadora com 1 loja e até 5 funcionários · Profissional → gráfica offset/digital ou comunicação visual com 6–30 funcionários, clientes PJ recorrentes e entregas/instalações agendadas · Rede → 3 ou mais unidades ou franquia.
- **Gráficas (fictícias):** Gráfica Ponto Certo (São Caetano do Sul, Centro), Expressa Print ABC (Santo André, Vila Assunção), Gráfica Digital Rudge (São Bernardo do Campo, Rudge Ramos), Copiadora Central Diadema (Diadema, Centro), Mauá Gráfica & Brindes (Mauá), Visual Sinal Comunicação Visual (Santo André), Etiquetas Ipiranga Rótulos (São Paulo, Ipiranga), Gráfica Rápida Mooca Express (São Paulo, Mooca), Offset Prudente (São Paulo, Vila Prudente), Rede PrintMais ABC (4 unidades: Santo André, São Bernardo, São Caetano e Mauá), Gráfica Serra Print (Ribeirão Pires), Impressos Barcelona (São Caetano do Sul, Barcelona), Copiadora Estrela Rio Grande (Rio Grande da Serra — descartada, ICP 35%, "fechando a loja").
- **Contatos:** cada gráfica com um contato fictício com cargo **Dono** ou **Gerente da unidade** (ex.: Sr. Antônio Ribeiro — dono da Gráfica Ponto Certo; Cláudia Menezes — gerente da unidade Santo André da Rede PrintMais ABC).
- **Consultores (fictícios):** Patrícia Nogueira (gestora comercial/closer), Diego Martins (SDR sênior, 140% da capacidade), Renata Alves (executiva de contas — visitas), Felipe Rocha (especialista de implantação & treinamento), Bruna Teixeira (suporte ao cliente), Lucas Ferraz (SDR júnior).
- **Oportunidades:** OPT-101 Expressa Print ABC · Profissional · R$ 399/mês · 70% (Proposta) · OPT-102 Gráfica Digital Rudge · Profissional · R$ 399/mês · 50% (Visita) · OPT-103 Rede PrintMais ABC · Rede · 4 unidades · R$ 1.396/mês · 85% (Proposta, fidelidade de 12 meses) · OPT-104 Copiadora Central Diadema · Básico · R$ 249/mês · 40% (Contato) · OPT-106 Visual Sinal Comunicação Visual · Profissional · R$ 399/mês · 50% (Visita) · + 2 fechadas (1 ganha, 1 perdida por "já usa planilha").
- **Assinaturas:** Gráfica Ponto Certo — Profissional R$ 399/mês (fidelidade vence em 30 dias) · Impressos Barcelona — Básico R$ 249/mês · Offset Prudente — Profissional R$ 399/mês (em renovação) · Etiquetas Ipiranga Rótulos — Profissional R$ 399/mês (chamado aberto) · Gráfica Rápida Mooca Express — Básico R$ 249/mês (em implantação).
- Avatares por iniciais ou `https://i.pravatar.cc`.

---

## ESTRUTURA DE PASTAS

```
src/
  app/            (rotas, AppLayout com Sidebar + Topbar, providers)
  components/
    layout/       (Sidebar, SidebarSection, SidebarItem, Topbar, CreateMenu, TenantSwitcher,
                   UserMenu, CommandPalette, PageHeader)
    ui/           (Card, KpiCard, Button, IconButton, Pill, Badge, Chip, Tabs, Modal,
                   HatchBar, AvatarStack, Table, FilterBar, EmptyState, Toast, Skeleton)
    crm/          (KanbanBoard, KanbanColumn, OpportunityCard, OpportunityModal, StageSelector)
  features/       (auth, dashboard, prospecting, pipeline, print-shops, post-sales,
                   tickets, management, activities, settings)
  services/ai.ts
  store/          (Zustand + selectors)
  data/seed.ts
  styles/tokens.css
  types.ts
```

---

## REQUISITOS GERAIS

- Interface em **português do Brasil**; moeda com `Intl.NumberFormat('pt-BR')` (valores recorrentes sempre com "/mês"); datas `dd/mm/aaaa` ou relativas ("Hoje, 14:30", "Amanhã, 10:00").
- CRUD funcional (criar, editar, excluir com confirmação) para gráficas, oportunidades, assinaturas, chamados e atividades.
- Estados vazios com o card hachurado; carregamento com skeleton.
- Acessibilidade: contraste AA, foco visível, Kanban e abas navegáveis por teclado, `aria-label` em botões de ícone.
- Responsivo a partir de 375 px: abaixo de 1024 px a sidebar vira drawer aberto pelo botão da topbar; o layout continua o mesmo.

---

## COMO TRABALHAR

1. Abra `docs/referencia-estilo.png` e liste só os elementos de estilo que vai aproveitar (lembre: o layout vem deste prompt, não da imagem).
2. Apresente um **plano** (arquivos, componentes e ordem) e aguarde meu OK.
3. Implemente nesta ordem: tokens + componentes de UI → AppLayout (Sidebar + Topbar) → store e seed → Painel de Controle → CRM/Funil (Kanban + modal) → Gráficas & Contas (Ficha 360º) → Prospecção (Dossiê IA) → Assinaturas & Pós-Venda / Chamados → Gestão de Vendas → Atividades, Configurações → Login.
4. Ao fim de cada etapa rode `npm run build` e `npm run lint`, corrija os erros e faça commit.
5. No final, crie a rota `/styleguide` com a paleta e todos os componentes de UI, para eu validar o visual.
6. Checagem final: confirme que nenhuma tela usa navegação no topo, painel mestre-detalhe ou outra estrutura vinda da imagem de referência.
