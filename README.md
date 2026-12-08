# SCsync CRM

CRM comercial 360º para vender o **Agenda Fit** (sistema de agendamento e cobrança) para gráficas de São Caetano do Sul, São Paulo e Grande ABC.

- Stack: React 18 + Vite + TypeScript (strict), Tailwind CSS v4, lucide-react, dnd-kit, react-router, Zustand (dados salvos no navegador).
- Paleta: laranja, preto e branco (`src/styles/tokens.css`). Logo em `src/assets/`.
- IA simulada em `src/services/ai.ts` (pronta para trocar por uma API real).
- Todos os dados de exemplo são fictícios (`src/data/seed.ts`).

## Rodar

```bash
npm install
npm run dev
```

Abra http://localhost:5173 — o login já vem com as credenciais de demonstração preenchidas.
Styleguide: http://localhost:5173/styleguide

## Verificar

```bash
npm run build
npm run lint
```
