import { request, registrations, journeyDuration } from '../lib/http.js';
import { uniqueUser } from '../lib/data.js';
import { NEW_PASSWORD, THINK_TIME } from '../lib/config.js';
import { sleep } from 'k6';

export function login(email, password, phase = 'load') {
  return request('POST', '/auth/login', 'POST /auth/login', 200, {
    body: { email, password }, phase,
    validate: b => b && typeof b.token === 'string' && b.user && b.user.email === email,
  });
}

export function registrationJourney(context) {
  const started = Date.now();
  const user = uniqueUser(context.runId, NEW_PASSWORD);
  const created = request('POST', '/auth/register', 'POST /auth/register', 201, {
    body: user, validate: b => b && b.user && b.user.email === user.email && Number.isInteger(b.user.id),
  });
  if (created.ok) {
    registrations.add(1);
    const loggedIn = login(user.email, user.password);
    if (loggedIn.ok) {
      // Correlation: reuse the JWT returned by login; validate the same user's identity.
      const me = request('GET', '/auth/me', 'GET /auth/me', 200, {
        token: loggedIn.data.token,
        validate: b => b && b.user && b.user.id === created.data.user.id && b.user.email === user.email,
      });
      if (me.ok) journeyDuration.add(Date.now() - started);
    }
  }
  // Think time is only in the closed model; the arrival-rate executor owns pacing.
  sleep(THINK_TIME + Math.random() * 0.5);
}
