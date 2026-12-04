# Reproducir la práctica de forma segura

Los comandos se ejecutan desde `Ejercicio5Cliente`, salvo indicación distinta.
Revisar recursos y costos antes de crear servicios. Usar bases vacías o de prueba.

## Infraestructura cloud

1. Preparar TiDB Cloud y su base; desde la raíz del repositorio, aplicar
   `Ejercicio5MyAPIGestor/database/tidb-schema.sql`. No importar filas del dump antiguo.
2. En Render, revisar el Blueprint Path
   `Ejercicio5MyAPIGestor/infra/render.yaml`, rama main y nombres de los servicios.
3. Proporcionar DB_URL, DB_USER y DB_PASSWORD de forma privada; la URL debe usar
   TLS con `sslMode=verify-full`. Proporcionar METRICS_TOKEN en ambos servicios.
4. Revisar el plan antes de sincronizar. Mantener Auto Sync No y Auto-Deploy Off
   cuando el despliegue del código quede a cargo de gestor-release.
5. Comprobar Live, /healthz, /login y la consulta de lectura al backend.

El Blueprint configura Render; no crea la cuenta cloud, TiDB ni sus credenciales.

## Jenkins y verificaciones

Requiere Jenkins con Java 21, Git, Pipeline Declarative, Pipeline Build Step,
Credentials Binding y Secret Text. Herramientas configuradas como JDK21 y
Maven3.9.11. Los Jenkinsfile usan Node y Trivy en `/var/jenkins_home/tools/`;
instalar esas herramientas o adaptar sus rutas de forma explícita.

| Job | Script Path desde la raíz del repositorio |
|---|---|
| gestor-release | Ejercicio5Cliente/ci/Jenkinsfile.release |
| gestor-frontend | Ejercicio5Cliente/Jenkinsfile |
| gestor-backend | Ejercicio5MyAPIGestor/Jenkinsfile |
| gestor-database | Ejercicio5MyAPIGestor/database/Jenkinsfile |

Todos usan el repositorio admin-proyectos y main. Usar checkout SCM completo para
el coordinador. Solo gestor-release consulta SCM cada dos minutos. Los otros jobs
conservan el parámetro GIT_COMMIT_SHA y ejecución coordinada/manual.

Credenciales de Jenkins, nunca valores en Git:

- gestor-sonar-token: Secret Text para el servidor Sonar configurado.
- gestor-db-ci: usuario y contraseña de gestor_ci, base aislada.
- gestor-render-back-hook y gestor-render-front-hook: Secret Text con hooks de
  los dos servicios autorizados. El script comprueba sus IDs de Render.

Sonar escucha en el puerto local 9000 y la base de CI en 13307. En contenedores,
los Jenkinsfile acceden a ellos mediante host.docker.internal. No usar dbgestor
ni TiDB productivo como base de la prueba destructiva MariaDbIT.

Ejecutar una vez el coordinador y verificar sus artefactos y el Live posterior
en Render. No sustituir un resultado fallido por una etiqueta manual de éxito.

## Observabilidad

```powershell
./observability/Preparar.ps1
docker compose -f observability/compose.yaml up -d
```

Para una instalación nueva, el token privado preparado por el script debe
configurarse también en ambos servicios Render. No sobrescribirlo durante una
demostración que ya funciona. Abrir Grafana en localhost:3000 y targets en 9090.

```powershell
docker compose -f observability/compose.yaml run --rm --no-deps --entrypoint promtool prometheus check config /etc/prometheus/prometheus.yml
docker compose -f observability/compose.yaml run --rm --no-deps --entrypoint promtool prometheus test rules /etc/prometheus/rules.test.yml
```

Las cinco reglas se prueban con series simuladas, sin apagar Render ni provocar
errores reales en la base. Para detener la recolección y su consumo de horas:

```powershell
docker compose -f observability/compose.yaml stop
```

## Rendimiento

En una ventana sin despliegues, con autorización sobre los destinos:

```powershell
./performance/Ejecutar.ps1
python performance/Analizar.py
```

El escenario fija dos destinos propios, solo GET, máximo tres usuarios y límite
de tiempo. El calentamiento queda separado. Conservar las muestras incluso si
no se cumple un umbral. No elevar la carga por defecto para conseguir una nota.

## Entrega técnica

Abrir INFORME-TECNICO.md y EVIDENCIAS.md. Los anexos incluyen reportes identificados
por fecha/ejecución, no capturas sin explicación. Revisar SEGURIDAD.md antes de
afirmar que el historial no contiene datos privados. La defensa se realiza en vivo.
