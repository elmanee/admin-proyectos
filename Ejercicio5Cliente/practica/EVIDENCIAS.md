# Evidencias y correspondencia con la práctica

Los archivos de esta carpeta son exportaciones y reportes, no una calificación.
El manifiesto registra tamaño y SHA256 para verificar integridad de los anexos.
Las fechas originales se conservan; una exportación del 4 de diciembre no
convierte una prueba del 2 de diciembre en una ejecución nueva.

## Matriz técnica

| Criterio del instrumento | Evidencia |
|---|---|
| Arquitectura DevOps, 6% | ARQUITECTURA.md: componentes, flujos, límites y decisiones |
| IaC, 12% | render.yaml versionado y sincronización histórica exitosa del Blueprint |
| Cloud e integración, 8% | cloud-http.json: login, health checks y lectura que accede a TiDB |
| CI/CD, calidad y seguridad, 10% | Ejecuciones Jenkins, aprobaciones de SHA, pruebas, JaCoCo, Quality Gates, Trivy y política preventiva. Revisar SEGURIDAD.md para el historial. |
| Monitoreo, 7% | Targets, dashboard, reglas, firing y recuperación; alcance de métricas/trazas documentado |
| Rendimiento, 7% | k6-summary.json, escenario versionado y reporte de 248 solicitudes con p95 y análisis |
| Informe técnico, 5% | INFORME-TECNICO.md, REPRODUCIR.md, BITACORA.md y referencias |
| Demostración, 5% | DEMOSTRACION.md prepara el recorrido; la ejecución y defensa presencial quedan por realizar |

Esta matriz no incluye portafolio de unidades I/II ni asistencia por instrucción
del estudiante. Los porcentajes se citan como pesos del instrumento; no son
puntos concedidos. La limpieza autorizada del historial se documenta en SEGURIDAD.md;
los SHA originales de reportes históricos se conservan sin alteración retrospectiva.

## Identificación de las ejecuciones

Consultar [jenkins-ejecuciones.json](evidencias/jenkins-ejecuciones.json) para los
jobs, números, resultados, parámetros y fecha de exportación. Los archivos
approved-release.json y render-deployments.json corresponden a la ejecución
indicada allí. Solo una ejecución posterior a la publicación de la política
acredita su paso por Jenkins.

Los Trivy en historico/ corresponden al 2 de diciembre. Incluyen resultados,
severidades y dependencias; cualquier coincidencia secreta se redacta. No deben
presentarse como escaneos nuevos de la última corrección.

## Anexos verificables

- [Limpieza autorizada del historial](evidencias/historial-saneado.json).
- [Correspondencia de SHA históricos de los reportes](evidencias/correspondencia-sha.json).
- [evidencias/approved-release.json](evidencias/approved-release.json) (554 bytes).
- [evidencias/cloud-http.json](evidencias/cloud-http.json) (629 bytes).
- [evidencias/control-seguridad-jenkins.txt](evidencias/control-seguridad-jenkins.txt) (458 bytes).
- [evidencias/gestor-backend-jacoco.xml](evidencias/gestor-backend-jacoco.xml) (63156 bytes).
- [evidencias/gestor-backend-pruebas.json](evidencias/gestor-backend-pruebas.json) (108 bytes).
- [evidencias/gestor-backend-quality-gate.json](evidencias/gestor-backend-quality-gate.json) (1439 bytes).
- [evidencias/gestor-database-jacoco.xml](evidencias/gestor-database-jacoco.xml) (63240 bytes).
- [evidencias/gestor-database-pruebas.json](evidencias/gestor-database-pruebas.json) (108 bytes).
- [evidencias/gestor-database-quality-gate.json](evidencias/gestor-database-quality-gate.json) (1236 bytes).
- [evidencias/gestor-frontend-jacoco.xml](evidencias/gestor-frontend-jacoco.xml) (48515 bytes).
- [evidencias/gestor-frontend-pruebas.json](evidencias/gestor-frontend-pruebas.json) (108 bytes).
- [evidencias/gestor-frontend-quality-gate.json](evidencias/gestor-frontend-quality-gate.json) (1438 bytes).
- [evidencias/grafana-dashboard.json](evidencias/grafana-dashboard.json) (13325 bytes).
- [evidencias/historico/alertas-firing-2026-12-02.json](evidencias/historico/alertas-firing-2026-12-02.json) (1242 bytes).
- [evidencias/historico/alertas-recuperadas-2026-12-02.json](evidencias/historico/alertas-recuperadas-2026-12-02.json) (66 bytes).
- [evidencias/historico/backend-dependencias.json](evidencias/historico/backend-dependencias.json) (49773 bytes).
- [evidencias/historico/backend-trivy.json](evidencias/historico/backend-trivy.json) (45355 bytes).
- [evidencias/historico/database-trivy.json](evidencias/historico/database-trivy.json) (45355 bytes).
- [evidencias/historico/frontend-dependencias.json](evidencias/historico/frontend-dependencias.json) (33927 bytes).
- [evidencias/historico/frontend-trivy.json](evidencias/historico/frontend-trivy.json) (31468 bytes).
- [evidencias/historico/iac-render-2026-12-02.json](evidencias/historico/iac-render-2026-12-02.json) (3952 bytes).
- [evidencias/historico/metricas-reales-2026-12-02.json](evidencias/historico/metricas-reales-2026-12-02.json) (1813 bytes).
- [evidencias/historico/proteccion-metricas-2026-12-02.json](evidencias/historico/proteccion-metricas-2026-12-02.json) (342 bytes).
- [evidencias/javascript-verificacion.json](evidencias/javascript-verificacion.json) (211 bytes).
- [evidencias/jenkins-ejecuciones.json](evidencias/jenkins-ejecuciones.json) (1731 bytes).
- [evidencias/prometheus-alerts.json](evidencias/prometheus-alerts.json) (65 bytes).
- [evidencias/prometheus-targets.json](evidencias/prometheus-targets.json) (5199 bytes).
- [evidencias/render-deployments.json](evidencias/render-deployments.json) (343 bytes).
- [evidencias/rendimiento/execution.json](evidencias/rendimiento/execution.json) (476 bytes).
- [evidencias/rendimiento/k6-summary.json](evidencias/rendimiento/k6-summary.json) (12814 bytes).
- [evidencias/rendimiento/monitor-after.json](evidencias/rendimiento/monitor-after.json) (3442 bytes).
- [evidencias/rendimiento/monitor-before.json](evidencias/rendimiento/monitor-before.json) (3441 bytes).
- [evidencias/rendimiento/monitor-history.json](evidencias/rendimiento/monitor-history.json) (6369 bytes).
- [evidencias/rendimiento/warmup.json](evidencias/rendimiento/warmup.json) (274 bytes).
- [evidencias/saneamiento-dump.json](evidencias/saneamiento-dump.json) (361 bytes).

- [Manifiesto SHA256](evidencias/manifest.json).
- [Escenario k6](../performance/gestor.k6.js).
- [Reporte interpretado](../performance/RESULTADO-20261202-230340.txt).
- [CSV de rendimiento](../performance/resultados-20261202-230340.csv).
- [Dashboard versionado](../observability/grafana/dashboards/gestor.json).
- [Reglas y pruebas de alertas](../observability/prometheus/).
- [Blueprint](../../Ejercicio5MyAPIGestor/infra/render.yaml).
- [Jenkinsfile coordinador](../ci/Jenkinsfile.release).

Los reportes originales completos de k6, incluidas muestras JSONL, permanecen
además en evidencias/rendimiento/20261202-230340 del equipo. La entrega publicada
contiene el resumen original, CSV y metadatos sin rutas personales.
