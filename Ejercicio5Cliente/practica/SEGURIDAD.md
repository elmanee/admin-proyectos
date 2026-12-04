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

## Historial saneado con autorización

El 4 de diciembre se autorizó y aplicó la limpieza de la rama main publicada.
Se ensayó primero en una copia aislada, se verificaron respaldos privados y se
publicó con force-with-lease contra el SHA aprobado, para no sobrescribir un
cambio concurrente. Se mapearon 24 commits y se revisaron los dos blobs del dump
alcanzables desde las ramas de trabajo: ninguno conserva filas de usuarios.

El árbol actual antes y después de reescribir fue idéntico. No se eliminaron
servicios Render ni se ejecutó SQL contra TiDB. Las referencias locales de
trabajo se alinearon; los checkpoints privados internos de Codex no se publican
ni se alteraron. Jenkins se detuvo durante la sustitución y se reactivó para
verificar los hashes nuevos. El mapa de commits y los respaldos quedan privados.

Los reportes originales conservan sus SHA y fechas como evidencia histórica;
no se modifican retrospectivamente para hacerlos pasar por ejecuciones nuevas.
La correspondencia permite relacionarlos con la historia saneada.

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
