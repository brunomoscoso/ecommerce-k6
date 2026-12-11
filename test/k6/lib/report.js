import { ENDPOINTS, PROFILE, TARGET_RATE, CLOSED_VUS, THINK_TIME, BASE_URL } from './config.js';

function values(data, key) { return (data.metrics[key] || {}).values || {}; }
const fmt = n => Number.isFinite(n) ? n.toFixed(2) : 'N/A';
const pct = n => Number.isFinite(n) ? (100 * n).toFixed(2) + '%' : 'N/A';

export function makeSummary(data) {
  const rows = ENDPOINTS.map(endpoint => {
    const loadTag = '{endpoint:' + endpoint + ',phase:load}';
    const tag = '{endpoint:' + endpoint + '}';
    const duration = values(data, 'http_req_duration' + loadTag);
    return {
      endpoint, count: values(data, 'http_reqs' + loadTag).count || 0,
      avg: duration.avg, p95: duration['p(95)'],
      app: values(data, 'application_errors' + tag).rate,
      client: values(data, 'client_errors' + tag).rate,
      transport: values(data, 'transport_errors' + tag).rate,
      valid: values(data, 'valid_response' + tag).rate,
    };
  });
  const dropped = values(data, 'dropped_iterations').count || 0;
  const table = ['| Endpoint | Requisições | Média (ms) | P95 (ms) | HTTP 5xx | HTTP 4xx | Transporte | Resposta válida | SLO |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---|'];
  const findings = [];
  for (const r of rows) {
    const breach = r.avg > 400 || r.app > 0.01;
    const reliable = r.count > 0 && r.client === 0 && r.transport === 0;
    const verdict = !reliable ? 'Investigar validade' : breach ? 'Violado' : 'Atendido';
    table.push('| ' + [r.endpoint, r.count, fmt(r.avg), fmt(r.p95), pct(r.app), pct(r.client), pct(r.transport), pct(r.valid), verdict].join(' | ') + ' |');
    if (breach && reliable) findings.push('- **' + r.endpoint + '**: ' + fmt(r.avg) + ' ms de média; ' + pct(r.app) + ' de 5xx em ' + r.count + ' requisições. ' +
      (r.avg > 400 ? 'Média superior a 400 ms. ' : '') + (r.app > 0.01 ? 'Erros de aplicação acima de 1%.' : ''));
  }
  const lines = [
    '# Evidências de performance — E-commerce Lab', '',
    'Execução finalizada em ' + new Date().toISOString() + ' (UTC). Perfil: ' + PROFILE + '.', '',
    'API: `' + BASE_URL + '`. Modelo fechado: ' + CLOSED_VUS + ' VUs no perfil load; think time base: ' + THINK_TIME + ' s. Modelo aberto: ' + TARGET_RATE + ' iterações/s por endpoint no patamar load (3 cenários simultâneos, uma request por iteração). O perfil smoke limita a 1 VU e 1 iteração/s por endpoint.', '',
    'Critérios: média de duração ≤ 400 ms; HTTP 5xx ≤ 1%. Respostas 4xx e falhas de transporte são medidas separadamente e, se presentes, exigem investigação antes de atribuir a violação à API. As métricas da fase setup não entram nesta tabela.', '',
    ...table, '', '## Violações observadas', '', ...(findings.length ? findings : ['Nenhuma violação confirmada nesta execução.']), '',
    'Iterações descartadas pelo k6: ' + dropped + '. ' + (dropped ? 'O throughput planejado não foi plenamente atingido; interprete com cautela.' : 'Nenhuma iteração descartada.'), '',
    '## Requisições reproduzíveis', '',
    '- GET /products?category=Electronics&page=1&limit=10 (sem body; HTTP 200 esperado).',
    '- GET /search/products?q=Notebook&category=Electronics&page=1&limit=10 (sem body; HTTP 200 esperado).',
    '- GET /orders (Authorization: Bearer JWT retornado por POST /auth/login; HTTP 200 esperado).',
    '- POST /auth/register (JSON com name, email único e password; HTTP 201 esperado).',
    '- POST /auth/login (JSON com email e password do cadastro; HTTP 200 esperado).',
    '- GET /auth/me (Bearer JWT da resposta de login; HTTP 200 esperado).', '',
    'A massa de consultas está em test/k6/data/search.json. Os exemplos representam a requisição efetivamente gerada pelo primeiro registro da massa; outras iterações rotacionam os registros.', '',
    '## Evidência e interpretação', '',
    'Os números são calculados a partir dos subgrupos de métricas do k6 com tags por endpoint. application_errors conta respostas HTTP 5xx, não inclui 4xx/transportes. A duração é a métrica http_req_duration. P95 é complementar, não é o SLO principal.', '',
    'Consulte dashboard.html (dashboard nativo do k6), summary.json (métricas brutas agregadas), execution.log (saída da execução) e o código em test/k6. Nenhuma métrica foi preenchida manualmente.', '',
    'Conclusão: ' + findings.length + ' endpoint(s) com violação observada e sem 4xx ou falhas de transporte. Resultados dependem do ambiente, da carga e da aleatoriedade da API.', '',
  ];
  const failed = Object.entries(data.metrics).flatMap(([name, metric]) =>
    Object.entries(metric.thresholds || {}).filter(([, result]) => !result.ok).map(([threshold]) => name + ': ' + threshold));
  // Never export setup_data: it can contain a live authentication token.
  const { setup_data, ...safeSummary } = data;
  return {
    'reports/summary.json': JSON.stringify(safeSummary, null, 2),
    'reports/evidencias.md': lines.join('\n'),
    stdout: lines.slice(0, 10 + rows.length).join('\n') + '\n\nThresholds violados: ' + failed.length + '\n' + failed.join('\n') + '\n',
  };
}
