# Seguridad de la entrega y datos históricos

## Corrección del árbol actual

El dump `../../dump-dbgestor-202406261453.sql` se conserva como esquema sin datos.
Se eliminaron cinco sentencias INSERT, incluidas las filas que contenían tres
contraseñas antiguas. Las seis tablas permanecen. No se modificó la base cloud
ni la contraseña de ninguna cuenta activa.

`../ci/repository-security.cjs` bloquea datos SQL de usuarios, archivos privados
versionados y firmas de tokens/llaves conocidas. Se ejecuta antes de los tres
jobs. Los tests comprueban bloqueos y excepciones de archivos de ejemplo.
Es una política preventiva acotada; Trivy y SonarQube continúan vigentes.

## Historial pendiente

La versión antigua del dump se añadió en el commit histórico de incorporación. Sanear HEAD no
borra el blob de commits previos. No se presenta este hallazgo como cerrado
en el historial. Para eliminarlo de la rama publicada hace falta una reescritura
revisada, respaldo privado y actualización forzada con protección frente a
cambios concurrentes. Esto cambia hashes y requiere conservar la correspondencia
con las evidencias históricas. No debe ejecutarse sin autorización expresa.

La limpieza de Git no revoca contraseñas ya conocidas ni elimina clones ajenos,
forks o cachés del alojamiento. Si alguna cuenta real conserva esas credenciales,
su propietario debe cambiarlas. No se conoce su vigencia actual.

## Hallazgos de dependencias

Los reportes originales de Trivy y los resultados de Sonar se conservan como
evidencia de su fecha y alcance. Las justificaciones XSLT/SSE explican por qué
dos CVE se consideraron no aplicables a esta configuración; no modifican la
severidad del escáner. Una Quality Gate aprobada no equivale a cero riesgos.

## Evidencias que no deben publicarse

Nunca adjuntar .secrets, .env privados, application-local.properties, tokens,
Deploy Hooks, credenciales de DB, inventarios completos del entorno ni reportes
Surefire con propiedades sensibles. En esta entrega se exportan resúmenes de
pruebas y reportes JaCoCo/quality gates que no requieren esos valores.
