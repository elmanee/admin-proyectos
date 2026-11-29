# Infraestructura cloud gratuita

El archivo `render.yaml` de la raiz define los dos servicios Docker existentes en Render mediante Blueprints. La rama de trabajo es `main`. Ambos servicios declaran `plan: free`, region Oregon, su directorio de construccion y comprobacion HTTP `/healthz`.

## Alcance

El frontend se conecta por HTTPS al backend. El backend usa el perfil `tidb` y una base existente en TiDB Cloud Starter. El Blueprint administra los servicios de Render; no aprovisiona la instancia TiDB ni importa su esquema. La creacion de la base y su inicializacion son pasos externos pendientes de automatizacion para una reproduccion completa. No se presenta esta configuracion como IaC completa de la base de datos.

Jenkins y SonarQube pueden ejecutarse localmente en Docker. No necesitan una instancia cloud para participar en el circuito. La integracion de sus resultados con la liberacion se verifica por separado.

## Reproduccion desde el navegador

1. Revisar los Dockerfiles, el perfil `application-tidb.properties` y el esquema `Ejercicio5MyAPIGestor/database/schema.sql` del repositorio.
2. Disponer de una instancia TiDB gratuita con el esquema compatible y conexion TLS. No importar datos personales ni el volcado historico para una demostracion nueva.
3. En Render abrir New > Blueprint y seleccionar este repositorio, rama `main`, ruta `render.yaml`.
4. Revisar que los dos servicios usan Free. En este workspace seleccionar Associate existing services para conservar las instancias y sus direcciones. En otro entorno revisar los nombres y la URL de la API antes de crear recursos.
5. Conservar o introducir en Render las variables `DB_URL`, `DB_USER` y `DB_PASSWORD`. Los campos `sync: false` no contienen secretos y no reemplazan las credenciales existentes. Nunca escribir sus valores en GitHub o capturas.
6. Aplicar el Blueprint y revisar Syncs, Resources y los eventos de cada servicio hasta comprobar el resultado.
7. Abrir `/healthz` en cada servicio y verificar el flujo frontend > backend > base de datos.

## Evidencia de IaC

- Definicion versionada: [render.yaml](../render.yaml).
- Commit inicial: `06c721ab9536808a8991a7abf395ab5389d2f43e`.
- Blueprint: `gestor-iac-gratis`.
- [Sincronizaciones en Render](https://dashboard.render.com/blueprint/exs-dc5tq9t6e07s73c49nf0/syncs). Requiere acceso al workspace.
- Fecha de configuracion: 29 de noviembre de 2026.

Para la defensa mostrar el YAML, el commit, la asociacion de los recursos y el resultado real de la sincronizacion. Una definicion valida no sustituye la evidencia de ejecucion exitosa.

## Costo y limitaciones

Presupuesto autorizado: $0. Mantener ambos servicios en Free y TiDB dentro de su cuota gratuita. No agregar tarjeta, activar capacidad de pago ni aumentar limites de gasto. El formulario para ampliar capacidad de TiDB solicita tarjeta; no se utilizo. Revisar cuotas de uso antes de cualquier prueba de carga.

Render puede suspender instancias gratuitas por inactividad y el primer acceso puede tardar. Las cuotas gratuitas son compartidas segun las condiciones de cada proveedor; no equivalen a disponibilidad continua garantizada. Si se agotan, conservar el presupuesto de $0 y esperar la renovacion de la cuota.

## Referencia

[Documentacion oficial de Render Blueprints](https://render.com/docs/infrastructure-as-code).
