import { request } from '../lib/http.js';
import { nextQuery, queryString } from '../lib/data.js';

function validPage(b) {
  return b && Array.isArray(b.items) && Number.isInteger(b.total) && b.items.length <= b.limit;
}

export function listProducts() {
  const { category, page, limit } = nextQuery();
  request('GET', '/products?' + queryString({ category, page, limit }), 'GET /products', 200, { validate: validPage });
}

export function searchProducts() {
  request('GET', '/search/products?' + queryString(nextQuery()), 'GET /search/products', 200, { validate: validPage });
}

export function listOrders(context) {
  request('GET', '/orders', 'GET /orders', 200, {
    token: context.token,
    validate: b => b && Array.isArray(b.items) && b.items.every(o => o.userId === context.userId),
  });
}
