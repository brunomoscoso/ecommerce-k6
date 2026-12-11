import { CLOSED_VUS, TARGET_RATE, PROFILE, ENDPOINTS } from './config.js';

const smoke = PROFILE === 'smoke';
const phases = smoke
  ? [{ duration: '3s', target: 1 }, { duration: '6s', target: 1 }, { duration: '3s', target: 0 }]
  : [{ duration: '10s', target: Math.min(3, TARGET_RATE) }, { duration: '10s', target: TARGET_RATE },
     { duration: '45s', target: TARGET_RATE }, { duration: '10s', target: 0 }];
function openScenario(exec) {
  return {
    executor: 'ramping-arrival-rate', exec, timeUnit: '1s', startRate: 1,
    preAllocatedVUs: smoke ? 3 : TARGET_RATE * 3,
    maxVUs: smoke ? 5 : TARGET_RATE * 5,
    stages: phases, gracefulStop: '20s',
  };
}
const thresholds = {
  'http_req_duration{phase:load}': ['avg<=400'],
  application_errors: ['rate<=0.01'],
  client_errors: ['rate==0'],
  transport_errors: ['rate==0'],
  valid_response: ['rate>=0.99'],
  'checks{phase:load}': ['rate>=0.99'],
  dropped_iterations: ['count==0'],
  registrations_success: ['count>0'],
};
for (const endpoint of ENDPOINTS) {
  const filter = '{endpoint:' + endpoint + '}';
  thresholds['http_req_duration' + '{endpoint:' + endpoint + ',phase:load}'] = ['avg<=400'];
  thresholds['http_reqs' + '{endpoint:' + endpoint + ',phase:load}'] = ['count>0'];
  thresholds['application_errors' + filter] = ['rate<=0.01'];
  thresholds['client_errors' + filter] = ['rate==0'];
  thresholds['transport_errors' + filter] = ['rate==0'];
  thresholds['valid_response' + filter] = ['rate>=0.99'];
}
export const options = {
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
  scenarios: {
    registration_closed: {
      executor: 'ramping-vus', exec: 'registration', startVUs: 1,
      stages: smoke ? phases : [{ duration: '20s', target: CLOSED_VUS }, { duration: '45s', target: CLOSED_VUS }, { duration: '10s', target: 0 }],
      gracefulRampDown: '20s', gracefulStop: '20s',
    },
    products_open: openScenario('products'),
    search_open: openScenario('search'),
    orders_open: openScenario('orders'),
  },
  thresholds,
};
