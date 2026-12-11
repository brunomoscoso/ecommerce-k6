# Evidências de performance — E-commerce Lab

Execução finalizada em 2026-12-11T16:00:03.466Z (UTC). Perfil: load.

API: `http://127.0.0.1:3000`. Modelo fechado: 4 VUs no perfil load; think time base: 1 s. Modelo aberto: 25 iterações/s por endpoint no patamar load (3 cenários simultâneos, uma request por iteração). O perfil smoke limita a 1 VU e 1 iteração/s por endpoint.

Critérios: média de duração ≤ 400 ms; HTTP 5xx ≤ 1%. Respostas 4xx e falhas de transporte são medidas separadamente e, se presentes, exigem investigação antes de atribuir a violação à API. As métricas da fase setup não entram nesta tabela.

| Endpoint | Requisições | Média (ms) | P95 (ms) | HTTP 5xx | HTTP 4xx | Transporte | Resposta válida | SLO |
|---|---:|---:|---:|---:|---:|---:|---:|---|
| POST /auth/register | 191 | 24.33 | 45.39 | 0.00% | 0.00% | 0.00% | 100.00% | Atendido |
| POST /auth/login | 191 | 21.54 | 32.75 | 0.00% | 0.00% | 0.00% | 100.00% | Atendido |
| GET /auth/me | 191 | 1.58 | 2.30 | 0.00% | 0.00% | 0.00% | 100.00% | Atendido |
| GET /products | 1409 | 734.51 | 817.09 | 0.00% | 0.00% | 0.00% | 100.00% | Violado |
| GET /search/products | 1409 | 1797.48 | 2016.86 | 0.00% | 0.00% | 0.00% | 100.00% | Violado |
| GET /orders | 1409 | 53.94 | 68.05 | 26.61% | 0.00% | 0.00% | 73.39% | Violado |

## Violações observadas

- **GET /products**: 734.51 ms de média; 0.00% de 5xx em 1409 requisições. Média superior a 400 ms. 
- **GET /search/products**: 1797.48 ms de média; 0.00% de 5xx em 1409 requisições. Média superior a 400 ms. 
- **GET /orders**: 53.94 ms de média; 26.61% de 5xx em 1409 requisições. Erros de aplicação acima de 1%.

Iterações descartadas pelo k6: 0. Nenhuma iteração descartada.

## Requisições reproduzíveis

- GET /products?category=Electronics&page=1&limit=10 (sem body; HTTP 200 esperado).
- GET /search/products?q=Notebook&category=Electronics&page=1&limit=10 (sem body; HTTP 200 esperado).
- GET /orders (Authorization: Bearer JWT retornado por POST /auth/login; HTTP 200 esperado).
- POST /auth/register (JSON com name, email único e password; HTTP 201 esperado).
- POST /auth/login (JSON com email e password do cadastro; HTTP 200 esperado).
- GET /auth/me (Bearer JWT da resposta de login; HTTP 200 esperado).

A massa de consultas está em test/k6/data/search.json. Os exemplos representam a requisição efetivamente gerada pelo primeiro registro da massa; outras iterações rotacionam os registros.

## Evidência e interpretação

Os números são calculados a partir dos subgrupos de métricas do k6 com tags por endpoint. application_errors conta respostas HTTP 5xx, não inclui 4xx/transportes. A duração é a métrica http_req_duration. P95 é complementar, não é o SLO principal.

Consulte dashboard.html (dashboard nativo do k6), summary.json (métricas brutas agregadas), execution.log (saída da execução) e o código em test/k6. Nenhuma métrica foi preenchida manualmente.

Conclusão: 3 endpoint(s) com violação observada e sem 4xx ou falhas de transporte. Resultados dependem do ambiente, da carga e da aleatoriedade da API.
