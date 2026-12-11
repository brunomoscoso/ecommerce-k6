# E-commerce Performance Lab | k6

**Autor:** Bruno Moscoso · Projeto acadêmico de testes de performance

Teste de carga da [API E-commerce Performance Lab](https://github.com/tiagotaq/ecommerce_performance_lab_api), utilizando a versão original do professor, sem alterar a aplicação. O objetivo é medir o desempenho de requisições válidas e identificar violações dos SLOs.

## 1. Objetivos e critérios de aceitação

- Duração **média** de cada endpoint: até 400 ms.
- Taxa de erros da aplicação (HTTP 5xx): até 1%.
- Nenhum erro HTTP 4xx nem falha de transporte nos fluxos válidos; esses erros são investigados separadamente para não confundir defeitos do teste com falhas do servidor.
- Nenhuma iteração descartada, para garantir que a carga planejada foi efetivamente aplicada.
- Checks de status e conteúdo; P95 como informação complementar, não como substituto da média.

## 2. Como executar (Windows, macOS ou Linux)

### Pré-requisitos

- Git, Node.js 18+ e npm (API original).
- [Grafana k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) 1.4.0 ou compatível com dashboard nativo.
- Dois terminais. Não utilize servidores de produção: o projeto destina-se ao laboratório local.

### Terminal 1 — subir a API original

Na raiz deste repositório, execute (os comandos são iguais no PowerShell e Bash):

```bash
git clone https://github.com/tiagotaq/ecommerce_performance_lab_api.git .lab
git -C .lab checkout 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119
cd .lab
npm ci
npm start
```

O commit fixado garante que o professor possa reproduzir a mesma aplicação. Se a pasta `.lab` já existir, apenas execute `cd .lab` e `npm start`. A API está em http://127.0.0.1:3000 e o Swagger em http://localhost:3000/api-docs. O armazenamento é em memória; reinicie a API entre execuções para partir da mesma massa inicial.

### Terminal 2 — validar e executar o teste, na raiz deste repositório

**PowerShell** (Windows):

```powershell
k6 version
k6 run -e PROFILE=smoke test/k6/main.js
$env:K6_WEB_DASHBOARD="true"
$env:K6_WEB_DASHBOARD_PORT="-1"
$env:K6_WEB_DASHBOARD_PERIOD="2s"
$env:K6_WEB_DASHBOARD_EXPORT="reports/dashboard.html"
k6 run -e PROFILE=load test/k6/main.js 2>&1 | Tee-Object -FilePath reports/execution.log
```

**Bash** (Linux/macOS ou Git Bash):

```bash
k6 version
k6 run -e PROFILE=smoke test/k6/main.js
K6_WEB_DASHBOARD=true K6_WEB_DASHBOARD_PORT=-1 K6_WEB_DASHBOARD_PERIOD=2s K6_WEB_DASHBOARD_EXPORT=reports/dashboard.html k6 run -e PROFILE=load test/k6/main.js 2>&1 | tee reports/execution.log
```

Alternativamente, use `./scripts/run.sh` (Bash) ou `./scripts/run.ps1` (PowerShell) para exportar os relatórios e preservar o código de saída do k6. O dashboard é exportado no fim: abra `reports/dashboard.html` com um navegador. Para visualização ao vivo, defina `K6_WEB_DASHBOARD_PORT=5665` e abra http://localhost:5665 durante a execução.

**Atenção:** thresholds violados fazem o k6 retornar código 99 (teste executado, desempenho reprovado). Isso é esperado nesta API didática e não significa que o script está quebrado; confira as métricas e os checks. A execução smoke sobrescreve summary.json e evidencias.md; execute load por último para a entrega.

### Variáveis de ambiente

Use `k6 run -e BASE_URL=http://127.0.0.1:3000 -e PROFILE=load -e TARGET_RATE=25 test/k6/main.js` ou o ambiente do terminal.

| Variável | Padrão | Finalidade |
|---|---|---|
| BASE_URL | http://127.0.0.1:3000 | URL do laboratório |
| LAB_EMAIL | cliente1@ecommerce.local | Usuário inicial para consulta de pedidos |
| LAB_PASSWORD | 123456 | Senha de demonstração da API |
| NEW_USER_PASSWORD | TesteK6!123 | Senha fictícia para cadastros |
| PROFILE | load | load ou smoke (teste funcional rápido) |
| TARGET_RATE | 25 | Iterações/s por cenário aberto no patamar load |
| CLOSED_VUS | 4 | Usuários simultâneos no cenário fechado, perfil load |
| THINK_TIME | 1 | Segundos base de pausa no modelo fechado |

As credenciais padrão são exclusivamente fictícias e locais. Não inclua credenciais reais em repositórios.

## 3. Cenários de carga

| Cenário | Executor | Fluxo | Modelo |
|---|---|---|---|
| registration_closed | ramping-vus | Cadastro único → login → perfil autenticado → pausa | Fechado |
| products_open | ramping-arrival-rate | GET /products com paginação e categoria | Aberto |
| search_open | ramping-arrival-rate | GET /search/products com filtros da massa | Aberto |
| orders_open | ramping-arrival-rate | GET /orders (JWT extraído no setup) | Aberto |

Todos executam em paralelo. Cada iteração dos três cenários abertos faz exatamente uma request; logo 25 iterações/s equivalem a 25 requests/s por cenário no patamar (75 requests/s somadas, mais as do fluxo fechado). O modelo fechado não tem throughput fixo: o ritmo depende do tempo de resposta e think time. O cenário aberto não usa sleep porque o executor controla a taxa.

### Perfil load (75 segundos de estágios, mais finalização)

| Tempo | VUs fechados | Taxa por cenário aberto | Taxa aberta total |
|---|---|---|---|
| 0–10 s | rampa de 1 rumo a 4 | 1 → 3 it/s | 3 → 9 req/s |
| 10–20 s | continua rampa até 4 | 3 → 25 it/s | 9 → 75 req/s |
| 20–65 s | 4 | 25 it/s | 75 req/s |
| 65–75 s | 4 → 0 | 25 → 0 it/s | 75 → 0 req/s |

`preAllocatedVUs` é 3 × TARGET_RATE por cenário aberto e `maxVUs` é 5 × TARGET_RATE, para manter o throughput quando a API demora. `dropped_iterations` verifica a suficiência dos VUs. O perfil smoke aplica cargas mínimas durante 12 segundos para validar o contrato (não serve para concluir sobre capacidade).

## 4. Mapeamento de todos os requisitos do trabalho

| Conceito exigido | Onde está no código | Como foi implementado |
|---|---|---|
| 1. Ramp-up e ramp-down (stages) | `test/k6/lib/options.js` — scenarios e phases | Crescimento gradual de VUs/iterações, patamar e redução até zero. |
| 2. Think time (sleep) | `test/k6/flows/auth.js` — registrationJourney | `sleep(THINK_TIME + Math.random() * 0.5)` simula a pausa de um usuário real; somente no modelo fechado. |
| 3. Checks | `test/k6/lib/http.js` — request; validadores em flows | Verifica status esperado e estrutura dos dados, incluindo identidade do usuário autenticado. |
| 4. Thresholds | `test/k6/lib/options.js` — thresholds | Média ≤ 400 ms e 5xx ≤ 1% globais e por endpoint, sem 4xx/transporte, checks ≥ 99% e zero descartes. |
| 5. Geração dinâmica de dados exclusivos | `test/k6/lib/data.js` — uniqueUser; `flows/auth.js` | E-mail composto por ID aleatório da execução, ID global de VU e contador de iteração no cenário. Nome e e-mail não são repetidos. |
| 6. Reaproveitamento de dados de outra request | `test/k6/flows/auth.js` — registrationJourney; `main.js` — setup; `flows/catalog.js` — listOrders | JWT extraído de POST /auth/login enviado em Authorization: Bearer nas rotas GET /auth/me e GET /orders. ID do cadastro também é conferido no perfil. |
| 7. Variáveis de ambiente | `test/k6/lib/config.js` | `__ENV` parametriza URL, credenciais, perfil, carga e think time, com valores padrão. |
| 8. SharedArray / Data Driven Test | `test/k6/lib/data.js` — nextQuery; `test/k6/data/search.json` | `new SharedArray(..., () => JSON.parse(open(...)))` carrega uma massa externa compartilhada. Cada iteração seleciona uma linha pelo índice de execução. |
| 9. Função setup | `test/k6/main.js` — setup | Verifica a saúde do serviço, autentica o cliente de laboratório e retorna token, ID e identificador da execução para os VUs; aborta se pré-requisito falhar. |
| 10. Métricas customizadas | `test/k6/lib/http.js` — Rate, Counter, Trend | application_errors (HTTP 5xx), client_errors (HTTP 4xx), transport_errors, valid_response; registrations_success (cadastros); registration_journey_duration (latência da jornada até perfil, sem think time). |
| 11. Modelo fechado | `test/k6/lib/options.js` — registration_closed | Executor ramping-vus, parametrizado por CLOSED_VUS. |
| 12. Modelo aberto | `test/k6/lib/options.js` — products_open, search_open, orders_open | Executor ramping-arrival-rate; throughput independente da duração de cada request, parametrizado por TARGET_RATE. |
| 13. Modularização | `test/k6/main.js`, lib/, flows/, data/ | Separação de configuração, dados, métricas/cliente HTTP, cenários, relatórios e fluxos de negócio. |

## 5. Contrato das requisições testadas

| Método | Endpoint | Dados | Esperado |
|---|---|---|---|
| POST | /auth/register | name, email único, password | 201, user |
| POST | /auth/login | email, password | 200, token e user |
| GET | /auth/me | Bearer JWT do login anterior | 200, perfil do mesmo usuário |
| GET | /products | category, page, limit (massa externa) | 200, lista paginada |
| GET | /search/products | q, category, page, limit (massa externa) | 200, lista paginada |
| GET | /orders | Bearer JWT obtido no setup | 200, pedidos do cliente autenticado |

A rotina de setup também chama GET /status. A consulta de pedidos é somente leitura: evita estoque esgotado ou carrinhos compartilhados causando erros legítimos de negócio. Não se pretende cobrir todas as rotas CRUD da API; o teste cobre os seis endpoints acima.

## 6. Relatórios e investigação do bônus

- `reports/dashboard.html`: dashboard HTML nativo do k6, gerado ao fim da execução de carga.
- `reports/summary.json`: saída agregada real por endpoint, produzida por handleSummary; o bloco setup_data é omitido para não exportar tokens de autenticação.
- `reports/evidencias.md`: documentação de resultados, exemplos de requisição, amostras e violações de SLO.
- `reports/execution.log`: saída real de terminal.
- `reports/evidencias.pdf`: documento de evidência da execução de 11/12/2026.
- `reports/api-errors.log`: linhas do log original da API que registraram as falhas temporárias (375 ocorrências).

O helper `request()` usa tags estáveis por método + rota e separa a fase setup da fase load. A taxa customizada de aplicação registra 1 para status entre 500 e 599 e 0 para os demais. Todos os requests planejados são válidos; o relatório só confirma uma violação como evidência se não houver 4xx nem falhas de transporte no endpoint. Um 503 é erro de aplicação, ao contrário de uma credencial inválida (401) ou payload inválido (400). A duração média inclui as respostas com erro; P95 é complementar.

Use o dashboard para acompanhar carga e duração ao longo do tempo, e o relatório tabular para comparar isoladamente o resultado de cada endpoint. Não compare apenas a média global, pois ela pode mascarar problemas específicos.

### Resultado da execução de referência (11/12/2026)

Foram realizadas 4.802 requisições (4.800 na fase de carga + 2 no setup), 191 cadastros, zero iterações descartadas e zero erros 4xx/transporte. O k6 terminou com código 99: oito thresholds cruzados. Três endpoints violaram os SLOs:

| Endpoint | Média | Taxa de HTTP 5xx |
|---|---:|---:|
| GET /products | 734,51 ms | 0% |
| GET /search/products | 1.797,48 ms | 0% |
| GET /orders | 53,94 ms | 26,61% (375/1.409) |

O PDF e o log do servidor documentam essa execução específica; novas execuções atualizam o dashboard, summary.json, evidencias.md e execution.log. Os resultados podem variar.

## 7. Estrutura

```text
ecommerce-k6/
├── README.md
├── scripts/
│   ├── run.ps1
│   └── run.sh
├── test/k6/
│   ├── main.js
│   ├── data/search.json
│   ├── flows/
│   │   ├── auth.js
│   │   └── catalog.js
│   └── lib/
│       ├── config.js
│       ├── data.js
│       ├── http.js
│       ├── options.js
│       └── report.js
└── reports/
```

## 8. Referências

- [API original do exercício](https://github.com/tiagotaq/ecommerce_performance_lab_api) (commit 2aa7a155eaf4d2de665940fcfa5a9d8cfc5e3119).
- [k6 — cenários](https://grafana.com/docs/k6/latest/using-k6/scenarios/).
- [k6 — thresholds](https://grafana.com/docs/k6/latest/using-k6/thresholds/).
- [k6 — SharedArray](https://grafana.com/docs/k6/latest/javascript-api/k6-data/sharedarray/).
- [k6 — web dashboard](https://grafana.com/docs/k6/latest/results-output/web-dashboard/).
