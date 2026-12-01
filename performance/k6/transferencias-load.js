import http from 'k6/http';
import { check } from 'k6';

export const options = {
    vus: 10,
    duration: '5m',

    thresholds: {
        http_req_duration: ['p(95)<800'],
        http_req_failed: ['rate<0.01']
    }
};

export default function () {

    const payload = JSON.stringify({
        cuentaOrigen: '4010000031',
        cuentaDestino: '4990000001',
        monto: 1000,
        concepto: `K6-${Date.now()}`
    });

    const headers = {
        Authorization: `Bearer ${__ENV.TOKEN}`,
        'Content-Type': 'application/json'
    };

    const response = http.post(
        'http://localhost:8080/api/transferencias',
        payload,
        { headers }
    );

    check(response, {
        'status es 201 o 202': (r) =>
            r.status === 201 || r.status === 202,
    });
}
