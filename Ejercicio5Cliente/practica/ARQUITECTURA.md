# Arquitectura de la práctica DevOps

El gestor separa presentación y API en dos aplicaciones Spring Boot Java 21.
Render aloja sus contenedores; TiDB Cloud conserva los datos. Jenkins y las
herramientas de observabilidad funcionan en el equipo del estudiante.

```mermaid
flowchart TD
    U["Usuario"] -->|HTTPS| F["Frontend Spring Boot y Thymeleaf en Render"]
    F -->|HTTPS REST y JSON| B["Backend Spring Boot en Render"]
    B -->|JDBC y TLS verify-full| D[("TiDB Cloud")]
    G["GitHub main"] -->|consulta cada 2 minutos| J["Jenkins gestor-release"]
    J --> P["Política de secretos y datos SQL"]
    P --> Q["Frontend, backend y database: mismo SHA"]
    Q --> T["Compilación, JUnit, JaCoCo, JavaScript y c8"]
    T --> S["SonarQube SAST y Quality Gate; Trivy y SBOM"]
    S -->|tres SUCCESS y SHA coincidente| H["Deploy Hooks privados con ref SHA"]
    H --> F
    H --> B
    Y["Blueprint render.yaml versionado"] -->|sincronización de infraestructura revisada| R["Configuración de servicios Render"]
    R --> F
    R --> B
    F -->|Prometheus protegido con Bearer| M["Prometheus local"]
    B -->|Prometheus protegido con Bearer| M
    X["Blackbox HTTP y TLS"] -->|healthz| F
    X -->|healthz| B
    X --> M
    M --> V["Grafana y alertas de umbral"]
    F --> L["Logs JSON en Render"]
    B --> L
    R --> N["Correo Render: fallos de servicio o despliegue"]
    K["k6 local: máximo 3 usuarios"] -->|GET login| F
    K -->|GET buscarProyecto ID 0| B
    V --> E["Revisión de métricas y errores"]
    L --> E
    E -->|diagnóstico, corrección y nuevo commit| G
```

## Decisiones y alcance

- **Dos aplicaciones desplegables:** el frontend genera HTML con Thymeleaf; no es
  un sitio estático ni una SPA. La API agrupa controladores, repositorios y JPA.
  El job database verifica persistencia y SQL; no es un tercer microservicio.
- **Blueprint como IaC:** administra la plataforma usada mediante YAML versionado.
  Define runtime Docker, directorios, rama, región, plan, health checks y variables.
  TiDB es una dependencia externa existente; el esquema está en
  `../../Ejercicio5MyAPIGestor/database/tidb-schema.sql`.
- **Aprobación automática:** significa tres verificaciones SUCCESS, no un clic
  manual. Todos deben acreditar el mismo commit y main debe seguir apuntándolo.
- **Sin rutas paralelas de entrega:** Render Auto-Deploy está Off y Blueprint
  Auto Sync está No. Una sincronización manual de infraestructura es una acción
  administrativa separada que puede producir un despliegue.
- **Secretos separados:** DB, Sonar, Deploy Hooks y METRICS_TOKEN permanecen en
  almacenes privados. Prometheus recibe su token mediante Docker secrets.
- **Observabilidad sin cambiar de plan:** CPU y heap se obtienen de la JVM;
  disponibilidad se mide aparte por HTTP/TLS. No representan RSS o CPU total del
  host Render. Grafana/Prometheus necesitan PC y Docker encendidos.
- **Trazas distribuidas:** no se incorporó OpenTelemetry tracing. En este alcance
  académico la instrumentación cubre métricas y logs por componente; no se afirma
  correlación de extremo a extremo mediante traceId. Si el docente exige trazas
  para este flujo HTTP distribuido, debe ampliarse la instrumentación.

## Ubicación de cada configuración

| Elemento | Archivo |
|---|---|
| Coordinación y entrega | `../ci/Jenkinsfile.release` y `../ci/deploy-render.cjs` |
| Política preventiva | `../ci/repository-security.cjs` |
| CI frontend | `../Jenkinsfile` |
| CI backend / persistencia | `../../Ejercicio5MyAPIGestor/Jenkinsfile` y `database/Jenkinsfile` |
| Infraestructura Render | `../../Ejercicio5MyAPIGestor/infra/render.yaml` |
| Tablero y reglas | `../observability/` |
| Carga controlada | `../performance/` |
