import http from 'k6/http';
import { check, group, sleep } from 'k6';
import { Rate, Trend } from 'k6/metrics';

/**
 * Full Web Performance & Load Test (SCRUM-65)
 *
 * Environment variables:
 *   BASE_URL           Backend API v1 base URL (default: http://localhost:8000/api/v1)
 *   LEARNER_EMAIL      Learner account email    (default: k6_learner@talkwithme.vn)
 *   LEARNER_PASSWORD   Learner account password (default: K6Learner@2026!)
 *   GUEST_TARGET_VUS   Peak VUs for Guest flow  (default: 10)
 *   LEARNER_TARGET_VUS Peak VUs for Learner flow(default: 5)
 *
 * Run:
 *   k6 run tests/k6/full_web_load_test.js
 *   k6 run --summary-export=tests/k6/reports/full_web_load_test.json tests/k6/full_web_load_test.js
 */

const BASE_URL = (__ENV.BASE_URL || 'http://localhost:8000/api/v1').replace(/\/+$/, '');
const LEARNER_EMAIL = __ENV.LEARNER_EMAIL || 'k6_learner@talkwithme.vn';
const LEARNER_PASSWORD = __ENV.LEARNER_PASSWORD || 'K6Learner@2026!';
const GUEST_TARGET_VUS = Number.parseInt(__ENV.GUEST_TARGET_VUS || '10', 10);
const LEARNER_TARGET_VUS = Number.parseInt(__ENV.LEARNER_TARGET_VUS || '5', 10);

// Per-endpoint custom duration trends (ms) & login success rate
const apiHealthDuration = new Trend('api_health_duration', true);
const apiAuthLoginDuration = new Trend('api_auth_login_duration', true);
const apiMeDuration = new Trend('api_me_duration', true);
const apiDashboardDuration = new Trend('api_dashboard_duration', true);
const apiScenariosDuration = new Trend('api_scenarios_duration', true);
const apiCoachTopicsDuration = new Trend('api_coach_topics_duration', true);
const apiProgressDuration = new Trend('api_progress_duration', true);
const apiGamificationDuration = new Trend('api_gamification_duration', true);
const loginSuccessRate = new Rate('learner_login_success_rate');

export const options = {
  scenarios: {
    guest_scenario: {
      executor: 'ramping-vus',
      exec: 'guestScenario',
      startVUs: 0,
      stages: [
        { duration: '10s', target: GUEST_TARGET_VUS },
        { duration: '20s', target: GUEST_TARGET_VUS },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
    learner_scenario: {
      executor: 'ramping-vus',
      exec: 'learnerScenario',
      startTime: '0s',
      startVUs: 0,
      stages: [
        { duration: '10s', target: LEARNER_TARGET_VUS },
        { duration: '20s', target: LEARNER_TARGET_VUS },
        { duration: '5s', target: 0 },
      ],
      gracefulRampDown: '5s',
    },
  },
  thresholds: {
    http_req_duration: ['p(95)<500'],
    http_req_failed: ['rate<0.01'],
  },
  summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
};

export function setup() {
  const healthRes = http.get(`${BASE_URL}/health`, {
    tags: { scenario: 'setup', endpoint: 'health' },
  });

  const ok = check(healthRes, {
    'setup: backend /health reachable (200)': (r) => r.status === 200,
  });

  if (!ok) {
    throw new Error(
      `Backend health check failed at ${BASE_URL}/health (status=${healthRes.status})`
    );
  }

  return { baseUrl: BASE_URL };
}

export function guestScenario(data) {
  const baseUrl = (data && data.baseUrl) || BASE_URL;

  group('Guest - Health Check', () => {
    const res = http.get(`${baseUrl}/health`, {
      tags: { scenario: 'guest', endpoint: 'health' },
    });
    apiHealthDuration.add(res.timings.duration);

    check(res, {
      'GET /health status is 200': (r) => r.status === 200,
      'GET /health body status is healthy': (r) => {
        try {
          return r.json('status') === 'healthy';
        } catch (_e) {
          return false;
        }
      },
    });
  });

  sleep(0.5);
}

export function learnerScenario(data) {
  const baseUrl = (data && data.baseUrl) || BASE_URL;
  let accessToken = null;

  group('Learner - Auth Login', () => {
    const payload = JSON.stringify({
      email: LEARNER_EMAIL,
      password: LEARNER_PASSWORD,
      rememberMe: false,
    });

    const loginRes = http.post(`${baseUrl}/auth/login`, payload, {
      headers: { 'Content-Type': 'application/json' },
      tags: { scenario: 'learner', endpoint: 'auth_login' },
    });
    apiAuthLoginDuration.add(loginRes.timings.duration);

    const loginOk = check(loginRes, {
      'POST /auth/login status is 200': (r) => r.status === 200,
      'POST /auth/login returns accessToken': (r) => {
        try {
          const body = r.json();
          const token = body.accessToken || body.access_token;
          return typeof token === 'string' && token.length > 0;
        } catch (_e) {
          return false;
        }
      },
    });

    loginSuccessRate.add(loginOk);

    if (loginOk) {
      const body = loginRes.json();
      accessToken = body.accessToken || body.access_token;
    }
  });

  if (!accessToken) {
    sleep(1);
    return;
  }

  const authHeaders = {
    Authorization: `Bearer ${accessToken}`,
  };

  group('Learner - Core Authenticated APIs', () => {
    // 1. /me - User Profile
    const meRes = http.get(`${baseUrl}/me`, {
      headers: authHeaders,
      tags: { scenario: 'learner', endpoint: 'me' },
    });
    apiMeDuration.add(meRes.timings.duration);
    check(meRes, {
      'GET /me status is 200': (r) => r.status === 200,
      'GET /me returns user id': (r) => {
        try {
          return Boolean(r.json('id'));
        } catch (_e) {
          return false;
        }
      },
    });

    // 2. /dashboard - Dashboard Overview
    const dashboardRes = http.get(`${baseUrl}/dashboard`, {
      headers: authHeaders,
      tags: { scenario: 'learner', endpoint: 'dashboard' },
    });
    apiDashboardDuration.add(dashboardRes.timings.duration);
    check(dashboardRes, {
      'GET /dashboard status is 200': (r) => r.status === 200,
    });

    // 3. /scenarios - Scenario Library
    const scenariosRes = http.get(`${baseUrl}/scenarios`, {
      headers: authHeaders,
      tags: { scenario: 'learner', endpoint: 'scenarios' },
    });
    apiScenariosDuration.add(scenariosRes.timings.duration);
    check(scenariosRes, {
      'GET /scenarios status is 200': (r) => r.status === 200,
    });

    // 4. /coach/topics - AI Coach Topics
    const coachTopicsRes = http.get(`${baseUrl}/coach/topics`, {
      headers: authHeaders,
      tags: { scenario: 'learner', endpoint: 'coach_topics' },
    });
    apiCoachTopicsDuration.add(coachTopicsRes.timings.duration);
    check(coachTopicsRes, {
      'GET /coach/topics status is 200': (r) => r.status === 200,
    });

    // 5. /progress/summary - Learning Progress (mapped from /progress in SCRUM-65)
    const progressRes = http.get(`${baseUrl}/progress/summary`, {
      headers: authHeaders,
      tags: { scenario: 'learner', endpoint: 'progress' },
    });
    apiProgressDuration.add(progressRes.timings.duration);
    check(progressRes, {
      'GET /progress/summary status is 200': (r) => r.status === 200,
    });

    // 6. /gamification/summary - Gamification & Achievements (mapped from /gamification in SCRUM-65)
    const gamificationRes = http.get(`${baseUrl}/gamification/summary`, {
      headers: authHeaders,
      tags: { scenario: 'learner', endpoint: 'gamification' },
    });
    apiGamificationDuration.add(gamificationRes.timings.duration);
    check(gamificationRes, {
      'GET /gamification/summary status is 200': (r) => r.status === 200,
    });
  });

  sleep(1);
}
