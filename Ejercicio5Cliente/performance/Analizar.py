"""Resume evidencia de k6 sin conservar cuerpos HTTP ni credenciales."""
from pathlib import Path
from datetime import datetime
from collections import defaultdict
import argparse
import csv
import json
import math
import urllib.parse
import urllib.request

parser = argparse.ArgumentParser()
parser.add_argument('directorio', nargs='?')
args = parser.parse_args()
base = Path(__file__).resolve().parent.parent
run = Path(args.directorio) if args.directorio else sorted((base/'evidencias/rendimiento').iterdir())[-1]
execution = json.loads((run/'execution.json').read_text(encoding='utf-8-sig'))
document = json.loads((run/'k6-summary.json').read_text(encoding='utf-8-sig'))
summary = document['summary']
duration = summary['state']['testRunDurationMs'] / 1000
groups = defaultdict(lambda: {'http_ms': [], 'client_ms': [], 'errors': [], 'requests': 0, 'checks': []})
phase_last = defaultdict(float)
first_iteration_start = math.inf
points = []
for line in (run/'k6-samples.jsonl').read_text(encoding='utf-8').splitlines():
    item = json.loads(line)
    if item.get('type') != 'Point':
        continue
    metric, data = item['metric'], item['data']
    tags = data.get('tags', {})
    timestamp = datetime.fromisoformat(data['time'].replace('Z', '+00:00')).timestamp()
    if metric == 'iteration_duration':
        first_iteration_start = min(first_iteration_start, timestamp - data['value']/1000)
    phase, endpoint = tags.get('scenario'), tags.get('endpoint')
    if not phase or not endpoint:
        continue
    if metric == 'http_reqs':
        phase_last[phase] = max(phase_last[phase], timestamp)
    for key in [('global','todos'), (phase,'todos'), ('global',endpoint), (phase,endpoint)]:
        group = groups[key]
        if metric == 'http_req_duration': group['http_ms'].append(data['value'])
        elif metric == 'client_latency': group['client_ms'].append(data['value'])
        elif metric == 'http_req_failed': group['errors'].append(data['value'])
        elif metric == 'http_reqs': group['requests'] += data['value']
        elif metric == 'checks': group['checks'].append(data['value'])

def percentile(values, quantile):
    if not values: return None
    ordered = sorted(values)
    index = (len(ordered)-1)*quantile
    low, high = math.floor(index), math.ceil(index)
    return ordered[low] + (ordered[high]-ordered[low])*(index-low)

phase_windows = {'global': duration}
for phase, start, planned_end in [('baseline',0,30),('controlled_load',35,105)]:
    actual_end = min(duration, planned_end)
    if math.isfinite(first_iteration_start) and phase in phase_last:
        actual_end = max(actual_end, phase_last[phase] - first_iteration_start)
    phase_windows[phase] = max(0, actual_end-start)

rows = []
for (phase,endpoint), group in sorted(groups.items()):
    window = phase_windows[phase]
    requests = int(group['requests'])
    if not requests: continue
    error_count = int(sum(group['errors']))
    rows.append({
        'phase': phase, 'endpoint': endpoint, 'requests': requests,
        'window_seconds': round(window,3),
        'throughput_requests_per_second': round(requests/window,3) if window else None,
        'successful_requests_per_second': round((requests-error_count)/window,3) if window else None,
        'http_errors': error_count,
        'http_error_percent': round(100*error_count/len(group['errors']),3) if group['errors'] else None,
        'http_average_ms': round(sum(group['http_ms'])/len(group['http_ms']),3),
        'http_p50_ms': round(percentile(group['http_ms'],0.5),3),
        'http_p95_ms': round(percentile(group['http_ms'],0.95),3),
        'http_max_ms': round(max(group['http_ms']),3),
        'client_p95_ms': round(percentile(group['client_ms'],0.95),3),
        'checks_pass_percent': round(100*sum(group['checks'])/len(group['checks']),3),
    })

thresholds = []
for name, metric in summary['metrics'].items():
    for rule, result in metric.get('thresholds',{}).items():
        thresholds.append({'metric':name,'rule':rule,'passed':result['ok']})

start = datetime.fromisoformat(execution['startedUtc']).timestamp()
end = datetime.fromisoformat(execution['endedUtc']).timestamp()
history, resources = {}, []
for metric_query in ['process_cpu_usage{job="gestor-apps"}', 'sum by(service)(jvm_memory_used_bytes{job="gestor-apps",area="heap"})', 'probe_success{job="gestor-availability"}']:
    query = urllib.parse.urlencode({'query':metric_query,'start':start,'end':end,'step':'15s'})
    try:
        with urllib.request.urlopen('http://127.0.0.1:9090/api/v1/query_range?'+query,timeout=10) as response:
            result = json.load(response)
        history[metric_query] = result
        for series in result['data']['result']:
            values = [float(value) for _,value in series['values'] if value not in ('NaN','+Inf','-Inf')]
            if values:
                resources.append({'query':metric_query,'service':series['metric'].get('service'),'observed_min':min(values),'observed_max':max(values),'samples':len(values)})
    except (OSError,ValueError,KeyError) as error:
        history[metric_query] = {'unavailable':True,'reason':type(error).__name__}

before = json.loads((run/'monitor-before.json').read_text(encoding='utf-8-sig'))
after = json.loads((run/'monitor-after.json').read_text(encoding='utf-8-sig'))
uptime_query = 'process_start_time_seconds{job="gestor-apps"}'
def starts(snapshot):
    return {series['metric']['service']:series['value'][1] for series in snapshot.get(uptime_query,{}).get('data',{}).get('result',[])}
before_starts, after_starts = starts(before), starts(after)
restarts = before_starts != after_starts if before_starts and after_starts else None
result = {'execution':execution,'measured_seconds':duration,'rows':rows,'thresholds':thresholds,
          'all_thresholds_passed':all(item['passed'] for item in thresholds),
          'restart_detected_between_snapshots':restarts,'resources_during_run':resources}
(run/'analysis.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(run/'monitor-history.json').write_text(json.dumps(history,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
with (run/'results.csv').open('w',newline='',encoding='utf-8-sig') as output:
    writer=csv.DictWriter(output,fieldnames=list(rows[0]));writer.writeheader();writer.writerows(rows)

global_row = next(row for row in rows if row['phase']=='global' and row['endpoint']=='todos')
if global_row['requests'] != int(summary['metrics']['http_reqs']['values']['count']):
    raise ValueError('El conteo de muestras no coincide con el resumen original de k6.')
if abs(global_row['http_p95_ms'] - summary['metrics']['http_req_duration']['values']['p(95)']) > 0.01:
    raise ValueError('El p95 calculado no coincide con el resumen original de k6.')
text = [
    'PRUEBA CONTROLADA DE RENDIMIENTO - GESTOR',
    f"Directorio: {run.name}",
    f"Inicio UTC: {execution['startedUtc']}",
    f"Fin UTC: {execution['endedUtc']}",
    f"Repositorio antes de medir: {execution['repositoryCommit']}",
    f"SHA256 del escenario: {execution['scriptSha256']}",
    'Herramienta: grafana/k6:2.4.0. Maximo 3 usuarios virtuales.',
    'Calentamiento excluido. Baseline 1 VU/30 s; pausa 5 s; carga gradual hasta 3 VUs/70 s.',
    'Solo GET /login y GET /buscarProyecto?id_proyecto=0 (consulta a TiDB sin un proyecto real).',
    '',
    'RESULTADO GLOBAL',
    f"Duracion medida: {duration:.2f} s; solicitudes: {global_row['requests']}.",
    f"Throughput completado: {global_row['throughput_requests_per_second']:.3f} solicitudes/s.",
    f"Latencia HTTP media: {global_row['http_average_ms']:.2f} ms; p95: {global_row['http_p95_ms']:.2f} ms; max: {global_row['http_max_ms']:.2f} ms.",
    f"Latencia total observada p95: {global_row['client_p95_ms']:.2f} ms.",
    f"Errores HTTP/transporte: {global_row['http_errors']} ({global_row['http_error_percent']:.2f}%).",
    f"Comprobaciones HTTP 200 y Content-Type aprobadas: {global_row['checks_pass_percent']:.2f}%.",
    '', 'COMPARACION POR FASE (todas las rutas)',
]
for phase in ['baseline','controlled_load']:
    matches=[row for row in rows if row['phase']==phase and row['endpoint']=='todos']
    if matches:
        row=matches[0]
        text.append(f"{phase}: {row['requests']} solicitudes / {row['window_seconds']:.2f} s = {row['throughput_requests_per_second']:.3f} req/s; p95 HTTP {row['http_p95_ms']:.2f} ms; error {row['http_error_percent']:.2f}%.")
text += ['', 'POR RUTA (toda la prueba)']
for row in rows:
    if row['phase']=='global' and row['endpoint']!='todos':
        text.append(f"{row['endpoint']}: {row['requests']} solicitudes; p95 HTTP {row['http_p95_ms']:.2f} ms; p95 total cliente {row['client_p95_ms']:.2f} ms; error {row['http_error_percent']:.2f}%.")
text += ['', 'RECURSOS OBSERVADOS DURANTE LA VENTANA']
for resource in resources:
    if resource['query'].startswith('process_cpu_usage'):
        text.append(f"{resource['service']}: CPU JVM maxima muestreada {100*resource['observed_max']:.2f}%.")
    elif 'jvm_memory_used_bytes' in resource['query']:
        text.append(f"{resource['service']}: heap JVM maximo muestreado {resource['observed_max']/1024/1024:.2f} MiB.")
    elif 'probe_success' in resource['query']:
        text.append(f"{resource['service']}: probe_success entre {resource['observed_min']:.0f} y {resource['observed_max']:.0f} (1 = disponible).")
baseline = next((row for row in rows if row['phase']=='baseline' and row['endpoint']=='todos'),None)
loaded = next((row for row in rows if row['phase']=='controlled_load' and row['endpoint']=='todos'),None)
if baseline and loaded:
    text += ['', 'INTERPRETACION DE ESTA EJECUCION',
        f"El throughput de la fase gradual fue {loaded['throughput_requests_per_second']/baseline['throughput_requests_per_second']:.2f} veces el baseline.",
        f"El p95 paso de {baseline['http_p95_ms']:.2f} a {loaded['http_p95_ms']:.2f} ms; esta diferencia pequena no demuestra una mejora de rendimiento.",
        'La comparacion describe un usuario frente a una mezcla gradual de uno a tres, no tres usuarios constantes.',
        'No hubo errores en las solicitudes medidas.' if global_row['http_errors']==0 else 'Hubo errores; revisar las muestras originales y las reglas incumplidas.',
    ]
text += ['', 'REVISION',
    'Umbrales fijados antes de ejecutar: p95 HTTP <3000 ms; errores <1%; comprobaciones >99%.',
    'Umbrales: '+('CUMPLIDOS' if result['all_thresholds_passed'] else 'ALGUNO NO SE CUMPLIO; revisar analysis.json'),
    f"Codigo k6: {execution['exitCode']}; reinicio entre snapshots: {restarts}.",
    'p95 significa que 95% de las muestras tardaron como maximo ese tiempo.',
    'El throughput global incluye la pausa de 5 s. Por fase usa la ventana programada, extendida si una ultima solicitud termino durante graceful stop.',
    'La latencia HTTP excluye DNS/TCP/TLS; la latencia total del cliente los incluye cuando se abre una conexion.',
    '', 'LIMITES',
    'Esta carga pequena y breve NO determina capacidad maxima, escalabilidad ni un SLA.',
    'No incluye navegador/assets, autenticacion, escrituras ni lecturas de proyectos existentes.',
    'La consulta de ID 0 recorre backend y base de datos, con resultado inexistente.',
    'El calentamiento, la red externa y el plan Render Free influyen en el resultado.',
    'Los recursos son muestras de Prometheus, no una medida continua de todos los picos.',
    'CPU corresponde al proceso JVM; memoria corresponde al heap JVM.',
    '', 'FUENTES',
    'https://grafana.com/docs/k6/latest/using-k6/metrics/reference/',
    'https://grafana.com/docs/k6/latest/using-k6/thresholds/',
]
(run/'RESULTADOS.txt').write_text('\n'.join(text)+'\n',encoding='utf-8')
print('\n'.join(text[:23]))
