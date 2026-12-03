import http from 'k6/http';
import { check, sleep } from 'k6';
import { Trend } from 'k6/metrics';

// Destinos fijos: esta prueba solo consulta las dos aplicaciones del proyecto.
const endpoints = [
    { name: 'frontend_login', url: 'https://admin-proyectos-front.onrender.com/login', type: 'text/html' },
    { name: 'backend_database_lookup', url: 'https://admin-proyectos-back.onrender.com/buscarProyecto?id_proyecto=0', type: 'application/json' },
];
const clientLatency = new Trend('client_latency', true);
const limits = {
    http_req_failed: [
        'rate<0.01',
        { threshold: 'rate<0.05', abortOnFail: true, delayAbortEval: '30s' },
    ],
    http_req_duration: ['p(95)<3000'],
    checks: ['rate>0.99'],
};
for (const phase of ['baseline', 'controlled_load']) {
    limits[`http_req_duration{scenario:${phase}}`] = ['p(95)<3000'];
    limits[`http_reqs{scenario:${phase}}`] = ['count>0'];
    limits[`http_req_failed{scenario:${phase}}`] = ['rate<0.01'];
    limits[`client_latency{scenario:${phase}}`] = ['p(95)<5000'];
}
for (const endpoint of endpoints) {
    limits[`http_req_duration{endpoint:${endpoint.name}}`] = ['p(95)<3000'];
    limits[`http_reqs{endpoint:${endpoint.name}}`] = ['count>0'];
    limits[`http_req_failed{endpoint:${endpoint.name}}`] = ['rate<0.01'];
    limits[`client_latency{endpoint:${endpoint.name}}`] = ['p(95)<5000'];
}

export const options = {
    scenarios: {
        baseline: { executor: 'constant-vus', vus: 1, duration: '30s', gracefulStop: '5s' },
        controlled_load: {
            executor: 'ramping-vus', startTime: '35s', startVUs: 1,
            stages: [
                { duration: '20s', target: 2 },
                { duration: '20s', target: 3 },
                { duration: '20s', target: 3 },
                { duration: '10s', target: 0 },
            ],
            gracefulRampDown: '5s', gracefulStop: '5s',
        },
    },
    thresholds: limits,
    summaryTrendStats: ['avg', 'min', 'med', 'max', 'p(90)', 'p(95)', 'p(99)'],
    discardResponseBodies: true,
    maxRedirects: 0,
    userAgent: 'Gestor-controlled-performance-test/1.0',
};
http.setResponseCallback(http.expectedStatuses(200));

export default function () {
    for (const endpoint of endpoints) {
        const started = Date.now();
        const response = http.get(endpoint.url, {
            timeout: '5s', redirects: 0,
            tags: { endpoint: endpoint.name, name: endpoint.name },
        });
        clientLatency.add(Date.now() - started, { endpoint: endpoint.name });
        check(response, {
            'HTTP 200': result => result.status === 200,
            'tipo de contenido esperado': result => (result.headers['Content-Type'] || '').includes(endpoint.type),
        }, { endpoint: endpoint.name });
    }
    sleep(1);
}

export function handleSummary(data) {
    const result = {
        protocol: 'HTTP (no navegador)',
        maxVirtualUsers: 3,
        baselineSeconds: 30,
        loadStartsAtSeconds: 35,
        loadSeconds: 70,
        requestTimeoutSeconds: 5,
        acceptance: 'Criterios orientativos de esta prueba: p95 HTTP <3000 ms y errores <1%; no son un SLA contratado.',
        endpoints: endpoints.map(endpoint => ({ name: endpoint.name, url: endpoint.url, method: 'GET' })),
        summary: data,
    };
    const messages = ['PRUEBA CONTROLADA DEL GESTOR', 'Maximo: 3 VUs. Baseline: 30 s; carga gradual: 70 s.'];
    for (const metric of ['http_req_duration', 'http_req_failed', 'http_reqs', 'client_latency']) {
        messages.push(`${metric}: ${JSON.stringify(data.metrics[metric]?.values || {})}`);
    }
    return {
        '/results/k6-summary.json': JSON.stringify(result, null, 2),
        stdout: messages.join('\n') + '\n',
    };
}
