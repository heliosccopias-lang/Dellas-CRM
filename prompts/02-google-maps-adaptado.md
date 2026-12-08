# Prompt — Prospecção Google (Google Maps Scraper Kit no Windows + Agenda Fit CRM)

> **Para que serve:** instalar o scraper do Google Maps do kit do Victor (vzbaggio) em outro computador e ligá-lo ao **Agenda Fit CRM**, para montar listas de **gráficas em São Caetano do Sul, São Paulo e Grande ABC**, seguindo o caminho que já foi validado no Lousa CRM em 14/11/2026 (Windows, **sem Docker e sem Linux — proibido instalar**, com a interface bonita de Mapa + Painel do kit).
> **Como usar:** rode este prompt **depois** que o `01-crm-adaptado.md` estiver construído. Cole tudo a partir de "PROMPT" no Claude Code, aberto na pasta raiz do Agenda Fit CRM.

---

## PROMPT

Quero usar este repositório para montar listas de gráficas do Google Maps e ligar ao meu CRM:
https://github.com/vzbaggio/google-maps-scraper-kit

Instale e configure tudo localmente neste computador, de ponta a ponta, e ligue ao CRM que está nesta pasta (**a pasta raiz do projeto Agenda Fit CRM, onde este Claude Code foi aberto** — a que tem `package.json`, `src/` e `prompts/`).

### Regras gerais

- **Antes de executar qualquer coisa**, leia o `README.md`, o `SETUP.md`, o `docker-compose.yml`, o `nginx.conf` e a pasta `frontend/` do repositório para entender a versão atual e os requisitos.
- **Não invente comandos.** Use apenas comandos válidos para a versão atual do repositório e para este sistema operacional. Se uma instrução abaixo não bater com o que o repositório tem hoje, siga o repositório e me avise do que mudou.
- **Repositório de terceiros:** leia cada script antes de rodar.
- Se faltar algum requisito, explique em uma frase e resolva o que for seguro automaticamente.
- **Só peça minha confirmação** para mudanças de sistema que possam afetar outras coisas: instalar programa com permissão de administrador, mexer no PATH, serviços ou reiniciar o PC (Linux, WSL e Docker não entram aqui: são proibidos, veja abaixo). Faça **uma pergunta por vez**, com opções para eu escolher.
- Tudo roda **só neste computador** (`127.0.0.1`). Nunca exponha o scraper na rede.
- ⛔ **Proibido instalar Linux:** não instale nem ative WSL/WSL2, Docker Desktop, máquina virtual ou qualquer distribuição Linux, nem ligue os recursos do Windows "Plataforma de Máquina Virtual" ou "Subsistema do Windows para Linux". Mesmo que o README do kit peça Docker, use o caminho sem Docker abaixo. Se algo só funcionar com Linux, pare e me explique em vez de instalar.

### Etapa 1 — Pasta e requisitos

1. Clone o repositório **fora do OneDrive, Google Drive ou Dropbox** (pastas sincronizadas travam com milhares de arquivos). Sugestão: `C:\Ferramentas\google-maps-scraper-kit`.
2. Verifique o que já existe na máquina: sistema operacional, Git, Node.js e Python (`py` no Windows). Me mostre uma tabela curta com o que tem e o que falta. Node.js e Git são os únicos programas de que este caminho precisa.

### Etapa 2 — Caminho sem Docker e sem Linux (obrigatório)

O kit oficial usa Docker (motor do scraper + nginx servindo a interface). **Aqui não**: o motor roda como `.exe` nativo do Windows e um pequeno servidor Node faz o papel do nginx. Nada de WSL, Docker ou máquina virtual, e a interface de Mapa + Painel do kit continua igual. Ignore os passos de Docker do `README.md`/`SETUP.md`; leia esses arquivos só para entender rotas, versão e uso.

### Etapa 3 — Motor do scraper no Windows

1. Descubra a versão do motor que o kit usa: é a tag da imagem `gosom/google-maps-scraper` no `docker-compose.yml`. Baixe o `.exe` para Windows **dessa mesma versão** nas releases de https://github.com/gosom/google-maps-scraper e coloque em `<pasta do kit>\windows\`.
2. Ligue o motor numa porta interna, só local:
   `google_maps_scraper.exe -web -addr 127.0.0.1:8081 -data-folder "<pasta do kit>\windows\webdata"`
   (confira os parâmetros com `google_maps_scraper.exe -h` antes).
3. **Teste pequeno:** uma busca com poucos resultados (`gráfica em São Caetano do Sul`, profundidade 1, idioma `pt`, sem e-mails) pela API `POST /api/v1/jobs` ou pelo `scripts/scrape.py` do kit. Confirme que veio **mais de 0 resultados**.
4. **Bug conhecido do Windows:** o `.exe` oficial pode terminar com **0 resultados** e o erro "unexpected page type" (issue gosom/google-maps-scraper#322). A causa é o parâmetro `--single-process` do Chromium, que a biblioteca `scrapemate` liga sempre e derruba o navegador no Windows. Se acontecer:
   - baixe o **Go portátil** (arquivo `.zip` oficial de go.dev) para `<pasta do kit>\windows\_build\`, **sem instalar como administrador e sem mexer no PATH**;
   - clone `gosom/google-maps-scraper` **na mesma versão** e a `scrapemate` na versão que o `go.mod` dele pede;
   - na `scrapemate`, localize onde `--single-process` é adicionado às opções do navegador e faça com que só valha no Linux (`runtime.GOOS == "linux"`);
   - aponte o `go.mod` do scraper para a sua cópia corrigida (`replace`) e compile o `.exe`;
   - repita o teste pequeno até vir resultado. Guarde o `.exe` oficial com outro nome para referência.

### Etapa 4 — Interface do kit (Mapa + Painel) sem Docker

1. Crie `<pasta do kit>\windows\servidor-interface.mjs`: um servidor **Node sem pacotes externos** que faça o mesmo papel do `nginx.conf` do kit, ouvindo em `127.0.0.1:8080`:
   - `/` → `frontend/index.html` (modo Mapa)
   - `/painel` → `frontend/painel.html` (modo Painel)
   - `/app/*` → arquivos da pasta `frontend/` (bloqueie `..` no caminho)
   - `/classic` → a página original do motor (`/`), aplicando o mesmo ajuste de htmx que o `scraper-proxy.inc` faz
   - qualquer outro caminho (`/api/...`, `/jobs`, `/download`...) → repassado para o motor em `127.0.0.1:8081`, sem compressão e com tempo limite longo
   - confira as rotas no `nginx.conf` da versão atual antes de escrever.
2. Crie o atalho `<pasta do kit>\windows\Iniciar Google Maps Scraper.cmd`, que:
   - liga o motor em segundo plano na mesma janela (`start "" /b ...` na porta 8081);
   - abre o navegador em `http://localhost:8080` depois de alguns segundos;
   - roda o `servidor-interface.mjs` em primeiro plano;
   - ao fechar a janela, desliga o motor também.
3. Teste: `http://localhost:8080` (Mapa), `http://localhost:8080/painel` (Painel) e `http://localhost:8080/api/v1/jobs` precisam responder. Abra uma busca concluída e confirme que os pinos das gráficas aparecem no mapa.

### Etapa 5 — Ligar ao Agenda Fit CRM

O motor bloqueia ser exibido dentro de outro site (`X-Frame-Options: DENY`) e não libera outro site para ler os dados dele (sem CORS). Por isso **não use iframe nem leitura direta**: o CRM abre o scraper numa aba nova.

1. **Preenchimento por link no kit:** no fim do `frontend/app.js` (depois de carregar as preferências), acrescente uma função que lê o endereço `#buscar=...&onde=...&qtd=...&idioma=...&email=1&raio=...&tempo=...` e **só preenche** o formulário de busca: o que procura, onde, quantidade (as profundidades que o kit usa: 1, 5, 10 ou 20), idioma, e-mails, raio e tempo. Depois limpa o endereço e mostra um aviso "Confira e clique em Pesquisar". **Nunca dispare a busca sozinho.**
2. **No Agenda Fit CRM**, crie uma opção no menu lateral **"Google Maps Scraper"** na seção **COMERCIAL & PROSPECÇÃO** (logo abaixo de "Prospecção"), com uma página no visual do CRM (mesmo padrão: card de cabeçalho com badge "PROSPECÇÃO · GOOGLE MAPS", cards translúcidos, botões em pílula, azul e branco) que tenha:
   - **status** do scraper (Ligado/Desligado), conferido a cada 10 s com uma requisição `no-cors` para `http://localhost:8080`;
   - botão **"Abrir com o Google"** → abre o Mapa do kit em aba nova;
   - botão **"Painel"** → abre `http://localhost:8080/painel`;
   - um formulário **Nova busca** nos mesmos passos do kit (o que procura, onde + raio, quantidade 20/60/120/200+, idioma, buscar e-mails, limite de tempo). Valores iniciais: o que procura = `gráfica`, onde = `São Caetano do Sul, SP`, quantidade = 60, idioma = `pt`. O botão "Abrir com o Google" leva esses campos pelo link do passo 1;
   - "Como ligar o scraper" (caminho do atalho `C:\Ferramentas\google-maps-scraper-kit\windows\Iniciar Google Maps Scraper.cmd`, com botão de copiar) e **ideias de busca para gráficas**, como chips clicáveis que preenchem o formulário (**uma cidade por busca** — o Google Maps não entende várias cidades numa busca só):
     - `gráfica em São Caetano do Sul`
     - `gráfica rápida em Santo André`
     - `gráfica em São Bernardo do Campo`
     - `gráfica em Diadema`
     - `gráfica em Mauá`
     - `gráfica em Ribeirão Pires`
     - `gráfica em Rio Grande da Serra`
     - `gráfica offset em São Paulo`
     - `gráfica rápida na Mooca, São Paulo`
     - `gráfica no Ipiranga, São Paulo`
     - `gráfica em Vila Prudente, São Paulo`
     - `comunicação visual em Santo André`
     - `comunicação visual em São Bernardo do Campo`
     - `copiadora em São Caetano do Sul`
     - `etiquetas e rótulos em São Paulo`
     - `impressão digital em Santo André`
3. **Opcional — trazer os resultados para o CRM:** crie um script que converta o CSV baixado do scraper em **gráficas** do Agenda Fit CRM (tipo `PrintShop`: nome, telefone, site, endereço, bairro, cidade, nota e nº de avaliações do Google, link do Google Maps), com origem **"Google Maps"**, status **"Prospect"**, sem consultor atribuído, e o tipo de gráfica deduzido pela categoria do Google (gráfica rápida, offset/digital, comunicação visual, copiadora, etiquetas/rótulos — na dúvida, "gráfica rápida"). Evite duplicadas comparando telefone e nome + cidade. O contato é o telefone público da empresa: **não invente nomes de pessoas** (nem de donos ou gerentes) para empresas reais — deixe o contato como "Dono ou gerente — a identificar". Me pergunte antes de substituir dados que já existem.

### Etapa 6 — Me entregue

Quando terminar, me diga em tabelas curtas:

- o que foi instalado (e confirme que **nada de Linux, WSL ou Docker** foi instalado);
- onde ficou a pasta do projeto (caminho completo);
- o link para clicar e abrir o scraper (Mapa e Painel);
- como iniciar e como desligar o scraper;
- como fazer uma busca simples:
  - pela interface;
  - pelo terminal (comando real do `scripts/scrape.py` do kit ou da API, testado);
  - pelo Agenda Fit CRM;
- o resultado do teste pequeno (quantas gráficas vieram, quantas com telefone e com site);

### Uso responsável

- Uma busca por vez evita bloqueio temporário do Google. Comece com profundidade 5 e só aumente se precisar.
- Telefones e e-mails coletados são dados pessoais: use conforme a LGPD.
- Créditos: motor **google-maps-scraper**, de Georgios Komninos (@gosom), licença MIT; kit de instalação **vzbaggio/google-maps-scraper-kit**.

---

## Referência — como ficou no Lousa CRM (14/11/2026)

> Esta tabela é de **outro projeto** (Lousa CRM, segmento educação). Ela fica aqui só como referência técnica do caminho validado; o teste do Agenda Fit usa `gráfica em São Caetano do Sul`.

| Item | Valor validado |
|---|---|
| Motor | gosom v1.18.1 recompilado como v1.18.2 (correção do `--single-process` só no Linux), Go portátil sem admin |
| Portas | motor `127.0.0.1:8081` · interface do kit `http://localhost:8080` |
| Teste | "escola em Campinas", profundidade 5, `pt` → 60 lugares (60 com telefone, 55 com site) |
| Atalho | `windows\Iniciar Google Maps Scraper.cmd` |
| Lição | o caminho com Docker pediu WSL (Linux), administrador e reinício, e foi abandonado: por isso este prompt proíbe Linux e usa só o caminho nativo do Windows |
