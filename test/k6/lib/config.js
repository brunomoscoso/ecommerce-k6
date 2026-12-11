export const BASE_URL = (__ENV.BASE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '');
export const EMAIL = __ENV.LAB_EMAIL || 'cliente1@ecommerce.local';
export const PASSWORD = __ENV.LAB_PASSWORD || '123456';
export const NEW_PASSWORD = __ENV.NEW_USER_PASSWORD || 'TesteK6!123';
export const THINK_TIME = Number(__ENV.THINK_TIME || 1);
export const TARGET_RATE = Number(__ENV.TARGET_RATE || 25);
export const CLOSED_VUS = Number(__ENV.CLOSED_VUS || 4);
export const PROFILE = __ENV.PROFILE || 'load';
if (!['load', 'smoke'].includes(PROFILE) || !Number.isInteger(TARGET_RATE) || TARGET_RATE < 1 ||
    !Number.isInteger(CLOSED_VUS) || CLOSED_VUS < 1 || !Number.isFinite(THINK_TIME) || THINK_TIME < 0 ||
    NEW_PASSWORD.length < 6) throw new Error('Configuração inválida: confira as variáveis no README.');
export const ENDPOINTS = [
  'POST /auth/register', 'POST /auth/login', 'GET /auth/me',
  'GET /products', 'GET /search/products', 'GET /orders',
];
