# Bitácora técnica de incidencias

Se documentan hechos de las ejecuciones conservadas. Una fecha de revisión no
modifica la fecha de un reporte original. No se incluyen valores de credenciales.

| Incidencia | Evidencia y diagnóstico | Corrección | Nueva ejecución y resultado |
|---|---|---|---|
| Entrega de código sin esperar las verificaciones | Render podía desplegar por commit mientras Jenkins analizaba aparte | Auto-Deploy Off, Auto Sync No, gestor-release, SHA fijo, tres SUCCESS y hooks privados | Release #2 aprobó frontend #7, backend #6 y database #8; ambos hooks aceptaron el SHA 3507127. Artefactos en anexos. |
| Obtención inicial de Jenkinsfile detenida | Release #1 no avanzó al obtener la definición ligera desde GitHub | Se canceló y se usó checkout SCM completo | Release #2 SUCCESS. No se eliminó el registro ABORTED de #1. |
| Configuración de jobs sobrescrita al reiniciar | El inicializador 30-gestor-ci.groovy reasignaba el SCM de jobs existentes | Conservar configuración de jobs ya creados; inicializar solo los ausentes | Configuración conservada e inspeccionada. No se afirma una prueba adicional de reinicio completo. |
| CPU/memoria no disponibles en Render Free | El dashboard nativo exige plan de pago para estas gráficas | Actuator/Micrometer con endpoint protegido y Prometheus/Grafana local | Release #3 SUCCESS; dos scrapes y dos probes Up, métricas CPU/heap reales. |
| Endpoint de métricas no aparecía en la prueba Spring | El contexto de prueba desactiva observabilidad de forma predeterminada | AutoConfigureObservability en MetricsEndpointTest | 59 pruebas frontend y 22 backend sin fallos en la instrumentación. |
| Métricas ausentes antes de publicar instrumentación | GestorMetricsUnavailable llegó a firing mientras HTTP seguía disponible | Se completó el despliegue instrumentado y el scrape autenticado | Alertas recuperadas automáticamente; registros antes/después en anexos. |
| Carga sin evidencia de percentiles y tasa de error | Faltaba un escenario repetible sobre los servicios propios | k6, hasta 3 VUs, calentamiento separado, GET sin escrituras, umbrales definidos antes | 248 solicitudes, p95 HTTP 265.52 ms, 2.360 req/s, errores 0%, salida 0; muestras conservadas. |
| Contraseñas históricas en dump SQL | Tres valores sin hash; cinco INSERT con datos en un archivo versionado | Se retiraron todos los INSERT, se preservaron seis tablas y se agregó política preventiva | Guard PASS y release #6 SUCCESS. Después, historial de main saneado con autorización, respaldo verificado y árbol actual idéntico; los dos blobs históricos revisados ya no contienen filas de usuarios. |

La corrección del 4 de diciembre se verificó en gestor-release #6: PASS de la
política antes de lanzar frontend #11, backend #10 y database #12; los cuatro
jobs finalizaron SUCCESS. Los anexos exportan esa ejecución y las 19 pruebas
JavaScript. No se atribuye a una ejecución histórica un cambio posterior.

Las ejecuciones #7 y #8 se cancelaron durante el mantenimiento autorizado del
historial y la sincronización de cachés Git; no se presentan como fallos de la
aplicación. La comprobación posterior se consulta en Jenkins y conserva su SHA
nuevo. No se detuvieron los servicios publicados para realizar esa limpieza.
