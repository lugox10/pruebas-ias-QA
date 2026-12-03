import http from 'k6/http';
import { check, sleep } from 'k6';

const profile = __ENV.TEST_TYPE || 'smoke';
const baseUrl = (__ENV.BASE_URL || 'http://localhost:8080').replace(/\/$/, '');
const requiresToken = profile !== 'smoke';

const profiles = {
    smoke: {
        executor: 'shared-iterations',
        vus: 1,
        iterations: 1,
        maxDuration: '30s'
    },
    latency: {
        executor: 'constant-vus',
        vus: 1,
        duration: '1m'
    },
    load: {
        executor: 'constant-vus',
        vus: 5,
        duration: '1m'
    },
    stress: {
        executor: 'ramping-vus',
        startVUs: 1,
        stages: [
            { duration: '20s', target: 3 },
            { duration: '20s', target: 5 },
            { duration: '20s', target: 8 },
            { duration: '20s', target: 10 },
            { duration: '10s', target: 0 }
        ],
        gracefulRampDown: '5s'
    },
    spike: {
        executor: 'ramping-vus',
        startVUs: 1,
        stages: [
            { duration: '20s', target: 2 },
            { duration: '5s', target: 10 },
            { duration: '20s', target: 10 },
            { duration: '10s', target: 2 },
            { duration: '10s', target: 0 }
        ],
        gracefulRampDown: '5s'
    },
    soak: {
        executor: 'constant-vus',
        vus: 2,
        duration: '10m'
    },
    capacity: {
        executor: 'ramping-vus',
        startVUs: 1,
        stages: [
            { duration: '20s', target: 1 },
            { duration: '20s', target: 3 },
            { duration: '20s', target: 5 },
            { duration: '20s', target: 8 },
            { duration: '10s', target: 0 }
        ],
        gracefulRampDown: '5s'
    }
};

if (!Object.prototype.hasOwnProperty.call(profiles, profile)) {
    throw new Error(
        `TEST_TYPE="${profile}" no reconocido. Usa: ${Object.keys(profiles).join(', ')}.`
    );
}

if (requiresToken && !__ENV.TOKEN) {
    throw new Error('Define TOKEN con un bearer token vigente para las pruebas API de solo lectura.');
}

const selectedProfile = profiles[profile];

export const options = {
    scenarios: {
        [profile]: selectedProfile
    },
    thresholds: {
        http_req_duration: ['p(95)<800'],
        http_req_failed: ['rate<0.01'],
        checks: ['rate>0.99']
    }
};

export default function () {
    const smokeTest = profile === 'smoke';
    const url = smokeTest
        ? `${baseUrl}/api/health`
        : `${baseUrl}/api/transferencias`;
    const headers = smokeTest
        ? {}
        : { Authorization: `Bearer ${__ENV.TOKEN}` };
    const response = http.get(url, { headers });

    if (smokeTest) {
        check(response, {
            'health responde HTTP 200': (result) => result.status === 200,
            'health reporta status ok': (result) =>
                result.status === 200 && result.body.includes('"status":"ok"')
        });
    } else {
        check(response, {
            'consulta de transferencias responde HTTP 200': (result) =>
                result.status === 200
        });
    }

    sleep(1);
}
