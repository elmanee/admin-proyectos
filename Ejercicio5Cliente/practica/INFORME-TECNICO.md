# Práctica: circuito DevOps con IaC, cloud y observabilidad

Asignatura: Gestión del Proceso de Desarrollo de Software, Unidad III.
Proyecto: gestor de proyectos del repositorio elmanee/admin-proyectos.
Revisión técnica: 4 de diciembre de 2026. Las ejecuciones de rendimiento e IaC
conservan su fecha original del 2 de diciembre; no se presentan como pruebas nuevas.
Este informe cubre la práctica, no el portafolio de otras unidades ni la asistencia.

## Objetivo y alcance

Demostrar un cambio desde Git hasta su despliegue controlado, con configuración
de infraestructura versionada, pruebas, calidad, seguridad, métricas, alertas y
análisis de carga. Se usan frontend y API Spring Boot, más base externa TiDB.
La práctica no constituye una certificación de seguridad ni capacidad productiva.

## Tecnologías y justificación

| Tecnología | Decisión |
|---|---|
| Java 21 / Spring Boot 3.5.16 | Aplicaciones existentes actualizadas y compilación homogénea |
| Docker / Render Free | Empaquetado separado de cada aplicación y alojamiento cloud existente |
| TiDB Cloud / JDBC TLS | Persistencia externa compatible con MySQL, sin depender del disco efímero |
| Render Blueprint | IaC nativo de la plataforma; no es obligatorio usar Terraform o Ansible |
| Jenkins | Coordinación, evidencias y bloqueo de despliegue según el SHA verificado |
| JUnit, Surefire, Failsafe | Pruebas Java y persistencia aislada en gestor_ci |
| JaCoCo / c8 | Cobertura Java y JavaScript; exclusión de clases de arranque explicada |
| SonarQube / Trivy / CycloneDX | SAST y calidad, vulnerabilidades/configuración/secretos e inventario resuelto |
| Actuator / Micrometer | Métricas JVM y solicitudes HTTP en formato Prometheus |
| Prometheus / Blackbox / Grafana | Recolección, comprobación HTTP/TLS, tablero y reglas |
| k6 2.4.0 | Carga HTTP pequeña y reproducible, con p95, throughput y errores |

## Arquitectura y flujo de liberación

[Diagrama y decisiones completas](ARQUITECTURA.md).
Jenkins consulta main cada dos minutos y fija RELEASE_SHA. La política preventiva
revisa los archivos versionados actuales. Los jobs frontend, backend y database
reciben GIT_COMMIT_SHA y publican VERIFIED_SHA. El coordinador exige SUCCESS y
coincidencia de los tres SHA. Verifica nuevamente main antes de usar los hooks
privados y enviar ref=SHA a Render. Los artefactos approved-release.json y
render-deployments.json registran aprobaciones e identificadores de despliegue.
SUCCESS del coordinador acredita solicitudes aceptadas; el estado Live se verifica
en Render. Los dos despliegues no son una transacción atómica.

## IaC y reproducción

`../../Ejercicio5MyAPIGestor/infra/render.yaml` configura los dos Web Services
Docker: raíz del proyecto, Dockerfile, contexto, rama main, región Oregon,
plan Free, /healthz y variables. La ejecución documentada adoptó los servicios
existentes y completó las acciones del Blueprint gestor-iac-gratis.

1. Proporcionar DB_URL, DB_USER, DB_PASSWORD y METRICS_TOKEN por canales privados.
2. Crear o revisar TiDB y aplicar su esquema en una base vacía autorizada.
3. Revisar nombres, región y costos del Blueprint antes de sincronizar.
4. Mantener Auto-Deploy Off y Auto Sync No en el circuito con aprobación Jenkins.
5. Verificar Live y acceso HTTP de ambos servicios. /healthz es una comprobación
   HTTP; no ejecuta una consulta SQL por cada llamada.

No se afirma que este YAML cree TiDB, sus credenciales ni el equipo local.
El SQL saneado no contiene filas y no se ejecuta automáticamente contra TiDB.

## Pruebas, calidad y seguridad

Los Jenkinsfile ejecutan Maven verify, JavaScript donde corresponde, cobertura,
SBOM, Trivy y SonarQube con espera de Quality Gate. JaCoCo exige cobertura de
métodos del alcance configurado; no equivale a 100% de ramas. Las clases de
arranque se excluyen para no medir el método main; código funcional permanece
en el alcance. La prueba MariaDbIT usa gestor_ci aislada, nunca la base de usuarios.

SonarQube realiza análisis estático del código; Trivy examina dependencias,
secretos y configuraciones. Una puerta Passed no equivale a cero avisos.
La corrección del 4 de diciembre se verificó con 19 pruebas JavaScript y
gestor-release #6 SUCCESS, junto con frontend #11, backend #10 y database #12.
Los informes históricos mantienen dos CVE críticos de dependencias
CVE-2026-47884 y CVE-2026-47890, justificados para la configuración revisada
por no activar XSLT ni fragmentos SSE; SecurityConfigurationTest apoya esa
revisión. No se rebaja su severidad ni se declara que la biblioteca quedó corregida.
Los reportes originales conservan la fecha y el alcance de cada escaneo.

Se detectaron tres contraseñas antiguas en el dump versionado. La corrección
elimina todos sus INSERT y mantiene seis tablas. La nueva política evita volver
a publicar datos SQL de usuarios, archivos privados y firmas de credenciales
conocidas. No sustituye a Trivy ni a una auditoría completa. Sanear el árbol
actual no borraba los commits anteriores. Después se autorizó y aplicó la limpieza
de main con respaldo y protección frente a cambios concurrentes, conservando el
árbol actual; [estado de seguridad](SEGURIDAD.md).

## Monitoreo, errores y alertas

El tablero local se provisiona desde `../observability/grafana/` y muestra
CPU del proceso JVM, heap, disponibilidad HTTP/TLS, latencia p95, tráfico y 5xx.
Las métricas requieren Bearer METRICS_TOKEN. Sin clave y para /actuator/env se
verificó HTTP 404; con clave, Prometheus recibe CPU y memoria reales.
Los logs JSON contienen método, patrón de ruta, estado y duración, sin cuerpos,
Authorization ni query string. Las excepciones se propagan y 5xx se registran
como ERROR. Los enlaces del tablero conducen a los logs de Render.

Las cinco reglas cubren caída de servicio (3 min), falta de métricas (3 min),
CPU JVM >80% (5 min), heap >85% (5 min) y errores HTTP >5% (3 min).
Se probaron con promtool. La falta de métricas se observó en firing antes de la
instrumentación y se resolvió al publicar ambas apps. Los umbrales se notifican
en el tablero; Render envía correo por fallo de servicio o despliegue.
No se afirma envío de correos de CPU/heap/5xx ni recepción verificada de un correo
de prueba. La retención local es de hasta siete días y 512 MB de series.

## Rendimiento y conclusiones de la prueba

Se ejecutó k6 desde el equipo con un usuario durante 30 s y, tras 5 s, una carga
gradual de uno a tres usuarios durante 70 s. Cada iteración hace GET /login y
GET /buscarProyecto?id_proyecto=0 y espera un segundo. La consulta alcanza TiDB
sin leer un proyecto real. No modifica registros ni simula un navegador completo.

| Medida | Resultado |
|---|---:|
| Ventana medida | 105.09 s |
| Solicitudes | 248 |
| Latencia HTTP media / p95 | 186.70 / 265.52 ms |
| p95 total cliente | 309.70 ms |
| Throughput global | 2.360 solicitudes/s |
| Errores | 0, equivalente a 0% |
| Baseline / carga gradual | 1.467 / 2.914 solicitudes/s |
| p95 baseline / carga gradual | 266.16 / 262.27 ms |

Se cumplieron los criterios definidos antes de medir: p95 HTTP <3000 ms,
errores <1% y comprobaciones >99%. No se detectó un reinicio entre snapshots.
El throughput de la fase gradual fue aproximadamente el doble con p95 parecido;
la pequeña diferencia de latencia no demuestra una mejora estadística. La prueba
no determina capacidad máxima, escalabilidad, rendimiento de escrituras o SLA.
El calentamiento se midió aparte; http_req_duration excluye DNS/TCP/TLS,
mientras client_latency los recoge cuando se abre una conexión.
[Reporte completo y CSV](../performance/LEEME.txt).

## Incidencias y decisiones de corrección

[Bitácora con problema, evidencia, diagnóstico, corrección y nueva ejecución](BITACORA.md).
Las correcciones se enlazan a reportes reales; lo pendiente no se presenta como resuelto.

## Límites operativos y conclusiones

El circuito demuestra las capacidades técnicas de la práctica con las herramientas
elegidas. Jenkins, SonarQube y observabilidad dependen del equipo local. Los avisos
nativos de Render siguen en la nube. Los scrapes mantienen actividad y consumen
horas de Render Free; dos servicios activos pueden agotar el cupo del workspace.
CPU/heap son métricas de aplicación, y el muestreo no observa cada pico instantáneo.
La autorización de operaciones y la migración completa de contraseñas antiguas
siguen siendo tareas para producción; la práctica no certifica seguridad productiva.
La defensa debe demostrar funcionamiento y explicar estos límites.

## Referencias y evidencias

- [Índice verificable y anexos](EVIDENCIAS.md).
- [Guion de demostración](DEMOSTRACION.md).
- [Repositorio](https://github.com/elmanee/admin-proyectos).
- [Render Blueprints](https://render.com/docs/infrastructure-as-code).
- [Spring Boot Actuator](https://docs.spring.io/spring-boot/3.5/reference/actuator/metrics.html).
- [Prometheus](https://prometheus.io/docs/prometheus/latest/configuration/configuration/).
- [Grafana provisioning](https://grafana.com/docs/grafana/latest/administration/provisioning/).
- [k6](https://grafana.com/docs/k6/latest/using-k6/metrics/reference/).
