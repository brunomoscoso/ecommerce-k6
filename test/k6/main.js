import { fail } from 'k6';
import { EMAIL, PASSWORD } from './lib/config.js';
import { request } from './lib/http.js';
import { login, registrationJourney } from './flows/auth.js';
import { listProducts, searchProducts, listOrders } from './flows/catalog.js';
import { makeSummary } from './lib/report.js';
export { options } from './lib/options.js';

export function setup() {
  const health = request('GET', '/status', 'GET /status', 200, {
    phase: 'setup', validate: b => b && b.status === 'ok',
  });
  if (!health.ok) fail('API indisponível: confirme BASE_URL e npm start.');
  const auth = login(EMAIL, PASSWORD, 'setup');
  if (!auth.ok) fail('Autenticação do laboratório falhou: confirme as credenciais.');
  return {
    runId: Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e9).toString(36),
    token: auth.data.token,
    userId: auth.data.user.id,
    startedAt: new Date().toISOString(),
  };
}

export function registration(ctx) { registrationJourney(ctx); }
export function products() { listProducts(); }
export function search() { searchProducts(); }
export function orders(ctx) { listOrders(ctx); }
export function handleSummary(data) { return makeSummary(data); }
