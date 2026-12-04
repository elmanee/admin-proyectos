# Demostración técnica de la práctica

Este guion no acredita la defensa; organiza lo que debe mostrarse en vivo.
No ejecutar cargas ni sincronizaciones de infraestructura sin revisar su alcance.

1. **Arquitectura.** Abrir ARQUITECTURA.md. Seguir una solicitud del navegador a
   frontend, API y TiDB, y un commit desde GitHub hasta Render y observabilidad.
2. **IaC.** Abrir render.yaml en GitHub y el Blueprint gestor-iac-gratis en Render.
   Mostrar la sincronización exitosa conservada y sus recursos. Explicar variables
   sync:false, TiDB externo, Auto Sync No y por qué una acción manual se revisa.
3. **Integración cloud.** Abrir /login y /healthz de ambos servicios. Mostrar Live.
   La consulta GET /buscarProyecto?id_proyecto=0 permite comprobar acceso a DB
   sin exponer registros. /healthz por sí solo no demuestra SQL.
4. **CI/CD.** Abrir gestor-release y una ejecución SUCCESS. Enseñar política
   preventiva, SHA, tres jobs, pruebas, cobertura, Sonar, Trivy y artefactos.
   No mostrar valores de credenciales. Explicar que cualquier fallo bloquea hooks.
5. **Calidad y seguridad.** Abrir JaCoCo y Quality Gate del commit correspondiente.
   Distinguir métodos, líneas, ramas y código nuevo. Explicar avisos residuales,
   pruebas de configuración y el estado documentado del dump/historial.
6. **Observabilidad.** Abrir http://localhost:3000/d/gestor-observability y
   http://localhost:9090/targets. Mostrar dos apps y dos probes Up, CPU/heap,
   solicitudes, 5xx y logs http_request en Render. Abrir reglas y evidencia de
   firing/recuperación; promtool permite reproducir cinco condiciones sin caída real.
7. **Rendimiento.** Abrir el reporte k6 y CSV. Explicar 1 a 3 VUs, lectura,
   calentamiento separado, p95 265.52 ms, 248 solicitudes y cero errores.
   Throughput observado no equivale a capacidad máxima.
8. **Retroalimentación.** Mostrar una incidencia de BITACORA.md, su corrección
   y la ejecución posterior. Terminar con límites operativos y qué se mejoraría.

Comprobaciones previas: Docker, Jenkins, Sonar y gestor_ci activos; Grafana y
Prometheus activos; conexión a Internet; repositorio y anexos accesibles.
La prueba de rendimiento no forma parte de cada commit. Para repetirla usar
performance/Ejecutar.ps1 en una ventana sin despliegues y con los límites ya definidos.
