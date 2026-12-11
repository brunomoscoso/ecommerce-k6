import http from 'k6/http';
import { check } from 'k6';
import { Rate, Counter, Trend } from 'k6/metrics';
import { BASE_URL } from './config.js';

export const applicationErrors = new Rate('application_errors');
export const clientErrors = new Rate('client_errors');
export const transportErrors = new Rate('transport_errors');
export const validResponse = new Rate('valid_response');
export const registrations = new Counter('registrations_success');
export const journeyDuration = new Trend('registration_journey_duration', true);

export function json(res) {
  try { return res.json(); } catch (_) { return null; }
}

export function request(method, path, endpoint, expectedStatus, { token, body, validate, phase = 'load' } = {}) {
  const tags = { endpoint, name: endpoint, phase };
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const res = http.request(method, BASE_URL + path, body === undefined ? null : JSON.stringify(body), {
    headers, tags, timeout: '15s', responseCallback: http.expectedStatuses(expectedStatus),
  });
  const parsed = json(res);
  const schemaOk = res.status === expectedStatus && (!validate || Boolean(validate(parsed)));
  check(res, { 'status esperado': r => r.status === expectedStatus, 'resposta válida': () => schemaOk }, tags);
  if (phase === 'load') {
    // All requests are intended to be valid. Separate 5xx from 4xx/connection errors.
    applicationErrors.add(res.status >= 500 && res.status <= 599, tags);
    clientErrors.add(res.status >= 400 && res.status <= 499, tags);
    transportErrors.add(res.status === 0, tags);
    validResponse.add(schemaOk, tags);
  }
  return { res, data: parsed, ok: schemaOk };
}
