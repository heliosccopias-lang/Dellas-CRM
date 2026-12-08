# Prompt para o Claude Code — CRM Comercial 360º (layout do protótipo + estilo da referência)

> **Antes de colar:** salve a imagem de referência visual em `docs/referencia-estilo.png` na raiz do projeto (o Claude Code consegue ler imagens). Troque `{{NOME_DO_SISTEMA}}` pelo nome da marca.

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

Você vai construir o **{{NOME_DO_SISTEMA}}**, um CRM comercial 360º de uma empresa B2B que vende tecnologia educacional (Google Workspace for Education, Chromebooks, formação docente com IA, Edpuzzle) para **secretarias municipais de educação, colégios privados e redes de ensino**.

Ciclo coberto: **prospecção com dossiê de IA → funil de vendas → proposta e assinatura → contrato e pós-venda → chamados técnicos → gestão da equipe**.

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
| `--danger` | `#E5484D` | Somente alertas críticos (SLA estourado, perda, sobrecarga) |
| `--warning` | `#F5A524` | Somente avisos (renovação próxima, prioridade média) |

Regras de cor:
- A interface é **azul e branca**. Onde o protótipo usava verde (botões, item ativo, badges, valores, "Ativo", "Ganho"), use os tons de azul acima.
- As cores por etapa do funil viram uma **escala de azuis** (do mais claro ao mais forte conforme a etapa avança). Vermelho fica só para "Perdido/Descartado" e alertas; âmbar só para avisos.
- Nada de verde na interface.

### Acabamento moderno (o que copiar da referência)
- **Raios grandes:** cards e modais `24px`; cards internos `18px`; botões, inputs, selects, chips e badges **sempre em pílula** (`9999px`).
- **Botões de ícone circulares** (40 px), fundo branco e borda `--border` — use no toggle da sidebar, no sino, nos botões de fechar e nas ações de linha.
- **Cards translúcidos** com `backdrop-blur(12px)` sobre o fundo em gradiente; sombra quase invisível (`0 1px 2px rgba(10,26,58,.04)`).
- **Tipografia:** fonte **Manrope** (300–700). Título de página 32–36 px peso 600 com `letter-spacing: -0.02em`. Números de KPI 32–36 px peso 600, com prefixo `R$` menor e em `--text-muted`, e unidades ("dias", "/mês") em peso 300.
- **Padrão hachurado** (listras diagonais 45°) como utilitário `.hatch`: barras de capacidade e de progresso, chips de status "Rascunho", colunas vazias do Kanban e cards vazios de "adicionar".
- **Pilhas de avatares** sobrepostos (−8 px) onde houver lista de responsáveis.
- Contraste claro/escuro: use `--navy-950` em pontos de destaque (cabeçalho da Pasta 360º, cabeçalho do modal de oportunidade, tooltip, badge do contador de filtros).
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
- Topo: logo + nome `{{NOME_DO_SISTEMA}}` e botão `‹` para recolher (no modo recolhido mostra só os ícones, com tooltip).
- Campo **"Buscar no menu…"** que filtra os itens.
- Itens agrupados em seções com título em caixa-alta pequena e seta para expandir/recolher a seção:
  - **PRINCIPAL:** Painel de Controle
  - **COMERCIAL & EDUCAÇÃO:** Prospecção (badge "IA"), CRM / Funil, Instituições, Propostas & Editais
  - **PROJETOS & PEDAGÓGICO:** Contratos & Pós-Venda, Chamados Técnicos
  - **GESTÃO & RELATÓRIOS:** Gestão de Vendas, Atividades Comerciais
  - **SISTEMA:** Configurações
- Item ativo: fundo `--blue-50`, texto e ícone `--blue-600` e barra vertical de 3 px à esquerda em `--blue-600`.
- Rodapé fixo: linha "Google for Education · Partner" e card do usuário (avatar com iniciais, nome, cargo em azul, botão de sair).

### Topbar
Da esquerda para a direita: botão circular de abrir/fechar a sidebar · busca global "Buscar secretaria, colégio, projeto educacional…" (abre também com `Ctrl/⌘+K`) · botão primário **"+ CRIAR"** com menu **Ações rápidas** (Nova Oportunidade, Novo Prospect (IA), Novo Contrato, Abrir Chamado Técnico) · seletor de **Unidade** (rótulo "UNIDADE" + nome da unidade + ícone) · sino com ponto de notificação · avatar com nome e cargo.

### Padrão de cada página
1. **Card de cabeçalho:** badge em pílula caixa-alta (ex.: "FUNIL COMERCIAL EDUCACIONAL") + texto auxiliar "• Google for Education Partner", título H1, subtítulo; à direita, as ações da página (botões e toggles).
2. **Linha de KPIs:** 4 ou 5 cards com label caixa-alta, ícone em círculo colorido, valor grande e legenda colorida embaixo.
3. **Conteúdo** do módulo.

Modais e formulários seguem o protótipo (modal centralizado sobre fundo escurecido com blur).

---

## TELAS E FUNCIONALIDADES (iguais ao protótipo)

### 0. Login
Tela dividida em duas colunas. Esquerda: logo, badge "GESTÃO COMERCIAL 360º · EDUCAÇÃO", título "Um olhar inovador / PARA A EDUCAÇÃO", texto de proposta de valor, 4 cards de pilares (1. Prospecção com IA, 2. CRM Educacional, 3. Formação & Google IA, 4. Pós-Venda & Suporte), linha de parceiros e rodapé. Direita: "Acesso ao Sistema", e-mail institucional, senha com botão de mostrar, "Manter conectado", "Esqueci minha senha", botão "Entrar no sistema →" e seletor **Unidade de operação (multi-tenant)** com texto "Operando como …". Credenciais de demonstração já preenchidas.

### 1. Painel de Controle
- Cabeçalho: badge com a unidade, "Bom dia, {nome}", subtítulo, botão "Nova Prospecção com IA".
- 5 KPIs: Instituições ativas (+4 nesta semana) · Reuniões marcadas (2 hoje) · Propostas & editais (R$ 1,8 mi em pipeline) · Fechamentos no mês (R$ 890k) · A renovar (destaque de aviso, ex.: "SME Santos / Dante").
- Coluna principal: **Funil consolidado · Ciclo comercial educacional** ("Ver funil completo ›") com 5 blocos: Dossiê pronto · Em abordagem · Reunião marcada · Proposta · Fechado/Ganho. Abaixo, **Alertas da operação** (3 alertas, cada um com ícone, título, descrição e botão: "Ver Pós-Venda", "Abrir Prospecção", "Ver Funil CRM").
- Coluna lateral: **Atividades comerciais** ("Ver todas") com cards de título, instituição, prioridade (ALTA/MÉDIA) e horário; card informativo do parceiro no fim.

### 2. Prospecção (IA)
- Cabeçalho: badge "PROSPECÇÃO INTELIGENTE COM IA", título "Prospecção Educacional", botão "+ Novo Prospect".
- 4 KPIs: Soluções educacionais · ICPs educacionais · Dossiês gerados no mês · Conversão em reunião.
- Abas em pílula: **Pipeline de Prospecção (contador)** · **Soluções & Produtos (contador)** · **ICP por Solução (badge IA)**.
- Pipeline em 4 colunas: 1. Dossiê pronto · 2. Em abordagem · 3. Reunião marcada · 4. Descartado (bolinha colorida + contador). Card: chip da solução, % de ICP, nome da instituição, cidade/UF, resumo truncado, "Contato:" decisor, valor estimado, botões "Ver Dossiê IA" e "Reunião".
- **Modal Dossiê IA:** avatar com iniciais, badge "DOSSIÊ IA" + "% ICP Match", nome; blocos Perfil institucional & educacional · Dores & desafios educacionais (destaque de alerta) · Pitch recomendado (destaque azul) · Decisor-chave & contatos (decisor, telefone, e-mail, cidade). Rodapé: "Fechar" e "Marcar Reunião & Avançar CRM" (cria oportunidade no funil).
- Soluções & Produtos: catálogo. ICP por Solução: critérios de perfil ideal.

### 3. CRM / Funil
- Cabeçalho: badge "FUNIL COMERCIAL EDUCACIONAL", título "CRM de Vendas Educacionais", toggle **Kanban / Visão Lista**, botão "+ Nova Oportunidade".
- 4 KPIs: Total de oportunidades · Valor potencial · Taxa de conversão · Em negociação.
- Barra de busca "Buscar por código (OPT-…), cliente, produto ou vendedor…" + "Exibindo X de Y registros".
- Kanban com rolagem horizontal: **Reunião marcada · Qualificação · Proposta enviada · Negociação · Fechado (Ganho) · Fechado (Perdido)**, cada coluna com contador e total em R$. Card: código `OPT-xxx`, badge "Dossiê IA", instituição, solução, bloco com Valor e "% Prob.", avatar e nome do responsável, data, botão "Ver Detalhes & Proposta". Drag-and-drop entre colunas.
- **Modal da oportunidade:** código + segmento, nome, solução, valor em destaque; abas **1. Resumo** (seletor visual de etapa com as 6 etapas, contato do cliente, responsável & fechamento com previsão e probabilidade) · **2. Dossiê IA** · **3. Proposta & Assinatura** (proposta técnica e comercial gerada, validade, status "Rascunho pronto", escopo técnico, valor total, condições de pagamento, botão "Enviar para assinatura eletrônica") · **4. Histórico**.
- **Regra:** mover para "Fechado (Ganho)" cria automaticamente um contrato em Pós-Venda e mostra um aviso.
- "Propostas & Editais" no menu abre esta mesma visão filtrada por oportunidades com proposta.

### 4. Instituições
- Cabeçalho: badge "GESTÃO UNIFICADA DE INSTITUIÇÕES", título "Instituições & Contas", botão "+ Nova Instituição".
- Barra de filtros: busca (instituição, CNPJ, contato ou cidade), Status, Origem, Consultor.
- Tabela: Cliente (nome, CNPJ, segmento) · Contato principal (nome, telefone, e-mail) · Local/Origem (cidade + chip de origem) · Vendedor (avatar) · Status · Ações (botão "Pasta 360º").
- **Modal Pasta 360º:** cabeçalho escuro (`--navy-950`) com badge "PASTA 360º INSTITUCIONAL", nome, CNPJ, segmento, cidade, contato principal, cargo, telefone/e-mail, LinkedIn e botões "+ Nova Oportunidade" e "+ Novo Contrato"; abas Resumo · Prospecção (IA) · Oportunidades · Propostas · Pós-venda · Documentos · Atividades · Histórico. O Resumo mostra Oportunidade em aberto, Contrato ativo & recorrência (código CTR, valor/mês, vigência) e Atividades recentes & histórico.

### 5. Contratos & Pós-Venda
- Cabeçalho: badge "PÓS-VENDA · RETENÇÃO & SUPORTE EDUCACIONAL", título, toggle **Contratos (contador) / Chamados (contador)**.
- Banner: "Integração automática — contratos são ativados no Pós-Venda assim que a proposta é marcada como Ganha no CRM".
- 4 KPIs: Contratos ativos · MRR (receita mensal) · Renovar em 30 dias · Chamados em aberto.
- Busca + filtro de status + botão "+ Novo Contrato".
- Tabela: Instituição de ensino (+ código CTR e segmento) · Plano/Solução · Valor mensal · Renovação (com chip "Vence em 30 dias") · Status (Ativo / Em renovação / Chamado aberto) · Ações ("+ Abrir Chamado").

### 6. Chamados Técnicos
Mesma tela de Pós-Venda com o toggle em **Chamados**: lista com título, instituição, contrato, prioridade, horas em aberto (destaque acima de 48 h), responsável e status.

### 7. Gestão de Vendas
- Cabeçalho: badge "EXCLUSIVO GESTOR COMERCIAL", título "Painel de Gestão Comercial", filtros Período · Consultores · Soluções.
- 4 KPIs: Prospecção → Reunião · Funil → Fechamento · Tempo médio até reunião (meta de SLA) · MRR total em carteira.
- **Carga de trabalho por consultor** (selo "Destaque em vermelho = sobrecarregado"): cards com avatar, nome, cargo, nº de oportunidades, pipeline em R$ e barra de capacidade; acima de 100% o card fica em alerta com link "Reatribuir leads".
- **Funil consolidado do ciclo comercial**: Dossiês IA gerados → Reuniões agendadas → Propostas enviadas → Fechado/Ganho → Pós-venda/Ativos, com quantidade e % por etapa.
- **Comparativo de eficiência entre consultores** (selo com média da equipe): cards com selo (Fora da curva / Desempenho consistente / Carga crítica / Baixa conversão), taxa de conversão, valor fechado, taxa de perda, gargalo/motivo de perda e botão "Oferecer suporte técnico" quando aplicável.
- **Diagnóstico IA** por consultor com ações (Agendar co-pilotagem, Enviar treinamento, Reatribuir leads, Alerta de SLA).
- **Gargalos identificados no ciclo comercial** (contador de gargalos ativos): prospecção, vendas/CRM e pós-venda, cada um com descrição e botão de ação.

### 8. Atividades Comerciais
Lista de follow-ups, reuniões e tarefas com prioridade, data/hora, instituição e status, com filtros por consultor e período.

### 9. Configurações
Dados da unidade, equipe e papéis, etapas do funil, catálogo de soluções, ICPs, notificações e botão "Restaurar dados de exemplo".

---

## MODELO DE DADOS (`src/types.ts`)

```ts
type NavigationTab = 'dashboard' | 'prospecting' | 'crm_pipeline' | 'clients' | 'proposals'
  | 'post_sales' | 'tickets' | 'management' | 'activities' | 'settings';

interface Tenant { id; name; segment; location; salesRepsCount; logoUrl? }
interface SalesRep { id; name; email; avatarUrl; role; dealsWon; revenueTotal; targetMonthly; conversionRate; capacity }
interface Solution { id; name; description; avgTicket }
interface ICP { id; solutionId; criteria: string[] }
interface Contact { name; role; phone; email; linkedin? }
interface Institution { id; name; cnpj; segment; city; state; origin; ownerId; status; mainContact: Contact }
interface ProspectDossier { id; institutionId; solutionId; icpScore; stage: 'dossier_ready'|'approaching'|'meeting'|'discarded';
  profile; pains: string[]; pitch; decisionMaker: Contact; estimatedValue; createdAt }
interface Opportunity { id /* OPT-101 */; institutionId; solutionId; value; probability; ownerId; expectedClose;
  stage: 'meeting'|'qualification'|'proposal_sent'|'negotiation'|'won'|'lost'; dossierId?; proposalId?; history: HistoryEntry[] }
interface Proposal { id; opportunityId; scope; totalValue; paymentTerms; validityDays; status: 'draft'|'sent'|'signing'|'signed'|'expired' }
interface Contract { id /* CTR-2026-042 */; institutionId; plan; monthlyValue; renewalDate; status: 'active'|'renewing'|'ticket_open' }
interface Ticket { id; contractId; institutionId; title; priority; openedAt; ownerId; status }
interface Activity { id; title; institutionId; ownerId; dueAt; priority: 'high'|'medium'|'low'; done }
```

KPIs, totais de coluna e funis devem ser **calculados a partir dos dados** (selectors), nunca fixos no JSX.

---

## DADOS DE EXEMPLO (`src/data/seed.ts`)

- **Unidade:** "Educação Básica & Redes — São Paulo/SP", 14 consultores.
- **Soluções:** Google Workspace for Education Plus & Gemini IA · Chromebooks Educacionais & Chrome Education Upgrade · Formação Docente & Capacitação com IA · Plataforma Edpuzzle & Didática Interativa.
- **Instituições:** SME Santos, SME Campinas (45.000 alunos), SME Ribeirão Preto (38.000 alunos), SME São Bernardo do Campo, Colégio Santa Cruz, Colégio Albert Sabin, Colégio Bandeirantes, Colégio Dante Alighieri, Colégio Visconde de Porto Seguro, Instituto Presbiteriano Mackenzie, Rede Marista de Ensino, Rede Salesiana de Escolas, Escola Infantil Pequenos Passos (descartada, ICP 35%).
- **Consultores:** Mariana Souza (gestora/closer), Carlos Silva (SDR sênior, 140% da capacidade), Roberto Lima (account executive), Ana Costa (especialista Google for Education), Sérgio Diniz (consultor pedagógico), Juliana.
- **Oportunidades:** OPT-101 SME Campinas R$ 280k 70% · OPT-102 Santa Cruz R$ 160k 50% · OPT-103 Rede Marista R$ 420k 85% (negociação, 800 Chromebooks, locação 24 meses) · OPT-104 Albert Sabin R$ 95k 40% · OPT-106 Mackenzie R$ 520k 50% · + 2 fechadas.
- **Contratos:** SME Santos R$ 24.500/mês · Bandeirantes R$ 18.500/mês · Salesiana R$ 31.000/mês (em renovação) · Dante Alighieri R$ 16.000/mês (chamado aberto) · Porto Seguro R$ 14.000/mês.
- Pessoas fictícias, avatares por iniciais ou `https://i.pravatar.cc`.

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
  features/       (auth, dashboard, prospecting, pipeline, institutions, post-sales,
                   tickets, management, activities, settings)
  services/ai.ts
  store/          (Zustand + selectors)
  data/seed.ts
  styles/tokens.css
  types.ts
```

---

## REQUISITOS GERAIS

- Interface em **português do Brasil**; moeda com `Intl.NumberFormat('pt-BR')`; datas `dd/mm/aaaa` ou relativas ("Hoje, 14:30", "Amanhã, 10:00").
- CRUD funcional (criar, editar, excluir com confirmação) para instituições, oportunidades, contratos, chamados e atividades.
- Estados vazios com o card hachurado; carregamento com skeleton.
- Acessibilidade: contraste AA, foco visível, Kanban e abas navegáveis por teclado, `aria-label` em botões de ícone.
- Responsivo a partir de 375 px: abaixo de 1024 px a sidebar vira drawer aberto pelo botão da topbar; o layout continua o mesmo.

---

## COMO TRABALHAR

1. Abra `docs/referencia-estilo.png` e liste só os elementos de estilo que vai aproveitar (lembre: o layout vem deste prompt, não da imagem).
2. Apresente um **plano** (arquivos, componentes e ordem) e aguarde meu OK.
3. Implemente nesta ordem: tokens + componentes de UI → AppLayout (Sidebar + Topbar) → store e seed → Painel de Controle → CRM/Funil (Kanban + modal) → Instituições (Pasta 360º) → Prospecção (Dossiê IA) → Contratos & Pós-Venda / Chamados → Gestão de Vendas → Atividades, Configurações → Login.
4. Ao fim de cada etapa rode `npm run build` e `npm run lint`, corrija os erros e faça commit.
5. No final, crie a rota `/styleguide` com a paleta e todos os componentes de UI, para eu validar o visual.
6. Checagem final: confirme que nenhuma tela usa navegação no topo, painel mestre-detalhe ou outra estrutura vinda da imagem de referência.
