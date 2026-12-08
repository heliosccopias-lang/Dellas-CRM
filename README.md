# Dellas · Sistema de agendamento com secretária no WhatsApp

Sistema próprio do Dellas para agenda, página de agendamento online e uma secretária com IA que atende pelo WhatsApp, conectado pela Evolution API (gratuita, por QR Code) ou pela API oficial da Meta.

## O que já funciona

- **Secretária no WhatsApp**: entende o pedido, consulta a agenda de verdade, marca, remarca, cancela, confirma presença e coloca na lista de espera. Ela não inventa horário nem preço: tudo vem do banco de dados. Quando não sabe responder, passa a conversa para a equipe e avisa no seu WhatsApp.
- **Página de agendamento** (`/agendar`): o cliente escolhe serviço, dia e horário pelo celular, sem precisar baixar app nem criar conta.
- **Painel** (`/admin`):
  - Agenda do dia por profissional, com status Confirmado, Atendido, Faltou e Cancelado, mais encaixe manual.
  - Números do mês: agendamentos, faturamento previsto, quantos a IA marcou, confirmações e faltas com o valor perdido.
  - Conversas: fila de quem pediu atendimento humano, resposta pela equipe (a IA pausa sozinha) e botão para devolver a conversa à IA.
  - Clientes: histórico, total gasto, faltas e notas internas.
  - Serviços, profissionais, horários de trabalho, folgas e feriados.
  - **Testar IA**: um simulador de WhatsApp para conversar com a secretária antes de ligar o número real.
  - Configurações: tudo o que a IA precisa saber sobre o negócio (pagamento, regras, endereço), além de antecedência, lembretes etc.
- **Lembretes automáticos** com pedido de confirmação. A resposta "SIM" do cliente já marca como confirmado.
- **Lista de espera**: quando alguém cancela, quem estava esperando aquele dia recebe aviso na hora.
- **Agenda do dia no WhatsApp de cada profissional**, todas as manhãs.

## Testar no computador

Precisa do Node.js 22 ou mais novo.

```bash
npm install
cp .env.example .env.local   # preencha pelo menos ANTHROPIC_API_KEY para a IA responder
npm run dev
```

Abra http://localhost:3000/agendar (clientes) e http://localhost:3000/admin (painel; sem `ADMIN_PASSWORD`, a senha local é `dellas`).
Sem `DATABASE_URL` os dados ficam num banco local na pasta `.data/`. Sem as chaves do WhatsApp nada é enviado de verdade, e as mensagens aparecem só no painel.

Testes: `npm test`.

## Colocar no ar

1. **Banco de dados (Supabase, plano grátis serve)**: crie um projeto e copie a "connection string" do Postgres (modo *Transaction pooler*) para `DATABASE_URL`. As tabelas são criadas sozinhas no primeiro acesso.
2. **Hospedagem (Vercel)**: importe este projeto e cadastre as variáveis do `.env.example` em Settings > Environment Variables.
3. **IA**: crie uma chave em console.anthropic.com e coloque em `ANTHROPIC_API_KEY`.
4. **WhatsApp pela Evolution API (opção gratuita, em uso)**:
   - A Evolution API é um programa gratuito, mas precisa rodar num servidor seu (uma VPS simples, ou Railway/Render). Ela não roda dentro da Vercel.
   - Crie uma instância chamada `dellas` e conecte o WhatsApp do salão lendo o QR Code.
   - Na Vercel, preencha `EVOLUTION_API_URL` (endereço do servidor), `EVOLUTION_API_KEY` (a chave global da Evolution) e `EVOLUTION_INSTANCE`.
   - Na instância, configure o webhook com a URL `https://SEU-SITE/api/whatsapp?token=EVOLUTION_WEBHOOK_TOKEN` e marque o evento `MESSAGES_UPSERT`.
   - Atenção: conexão por QR Code não é oficial. O WhatsApp pode desconectar ou bloquear o número se houver muitas mensagens automáticas. Evite disparos em massa e mantenha o celular conectado à internet.
   - Pela Evolution não existem modelos da Meta: lembretes e agenda do dia vão como mensagem normal.

   **Ou WhatsApp oficial (Meta)**:
   - Em developers.facebook.com, crie um app do tipo *Business* e adicione o produto WhatsApp. Cadastre e verifique o número do Dellas.
   - Gere um token permanente (System User no Business Manager) para `WHATSAPP_TOKEN` e copie o *Phone number ID* para `WHATSAPP_PHONE_NUMBER_ID`.
   - Em WhatsApp > Configuration > Webhook, use a URL `https://SEU-SITE/api/whatsapp` e o mesmo texto de `WHATSAPP_VERIFY_TOKEN`. Assine o campo `messages`.
   - Copie o *App Secret* (Configurações do app > Básico) para `WHATSAPP_APP_SECRET`.
   - O número usado na API oficial deixa de funcionar no aplicativo WhatsApp Business do celular. As conversas passam a ser vistas no painel.
5. **Modelos de mensagem (só na API oficial)**: lembretes e a agenda do dia são mensagens que o salão inicia. Depois de 24h sem conversa, a Meta só entrega esse tipo de mensagem usando um modelo aprovado. Crie no WhatsApp Manager, categoria *Utilidade*, idioma *Português (BR)*:
   - Lembrete (`WHATSAPP_TEMPLATE_LEMBRETE`): `Oi, {{1}}! Lembrando do seu horário: {{2}}, {{3}}, com {{4}}. Você confirma? Responda SIM, ou diga se precisa remarcar.`
   - Agenda do dia (`WHATSAPP_TEMPLATE_AGENDA_DIA`): `Bom dia, {{1}}! Sua agenda de hoje: {{2}}`
6. **Agendador a cada 15 minutos**: chame `GET https://SEU-SITE/api/cron/tick` com o cabeçalho `Authorization: Bearer CRON_SECRET`. Pode usar o cron-job.org (grátis) ou o Cron da Vercel no plano Pro.

## Custos estimados

- Vercel e Supabase: grátis no começo.
- Meta: as respostas aos clientes dentro de 24h são gratuitas. Lembretes por modelo de *Utilidade* são cobrados por mensagem, em centavos.
- IA: cobrada por uso na Anthropic. O modelo pode ser trocado em `ANTHROPIC_MODEL`.

## Próximos passos sugeridos

- Sinal via Pix (Mercado Pago ou Asaas), exigido só para quem já faltou antes.
- Entender áudios (exige um serviço de transcrição).
- Pedido de avaliação pelo WhatsApp depois do atendimento.
- Comissões, caixa e pacotes.

## Como o código está organizado

- `src/lib/availability.ts`: cálculo de horários livres (função pura, com testes).
- `src/lib/booking.ts`: agendar, remarcar e cancelar, com nova checagem dentro de uma transação para evitar dois clientes no mesmo horário.
- `src/lib/ai.ts`: a secretária (Claude com ferramentas que leem e escrevem na agenda).
- `src/lib/conversation.ts`: entrada das mensagens, pausa da IA e passagem para humano.
- `src/lib/whatsapp.ts`: envio pela Evolution API ou pela Meta, e leitura dos webhooks.
- `src/lib/jobs.ts`: lembretes e agenda do dia.
- `src/app/admin/*`: painel. `src/app/agendar`: página pública.
