import { SharedArray } from 'k6/data';
import exec from 'k6/execution';

const queries = new SharedArray('catalog search criteria', () => JSON.parse(open('../data/search.json')));

export function nextQuery() {
  return queries[exec.scenario.iterationInTest % queries.length];
}

export function uniqueUser(runId, password) {
  // Global VU ID + per-VU iteration, disjoint even when VUs run concurrently.
  const key = runId + '-' + exec.vu.idInTest + '-' + exec.vu.iterationInScenario;
  return { name: 'Cliente K6 ' + key, email: 'k6-' + key + '@example.test', password };
}

export function queryString(params) {
  return Object.keys(params).map(key => encodeURIComponent(key) + '=' + encodeURIComponent(params[key])).join('&');
}
