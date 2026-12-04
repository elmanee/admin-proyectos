# Práctica técnica actual

Ver [informe](practica/INFORME-TECNICO.md), [arquitectura](practica/ARQUITECTURA.md),
[evidencias](practica/EVIDENCIAS.md) y [demostración](practica/DEMOSTRACION.md).
Los resultados históricos siguientes no sustituyen las ejecuciones actuales.

# Cliente - Java 21



Requiere JDK 21. Incluye Maven Wrapper 3.9.11.



```powershell

.\mvnw.cmd clean verify

.\mvnw.cmd spring-boot:run

```



Interfaz: http://localhost:8082. La API usa http://localhost:8081; se puede cambiar con `API_URL`.



El `Jenkinsfile` ejecuta compilación, pruebas, JaCoCo, Trivy y SonarQube. El directorio de trabajo esperado es la raíz del repositorio padre, que contiene ambos proyectos.



El reporte JaCoCo se genera en `target/site/jacoco/index.html`; `verify` exige 100% de cobertura de métodos. Solo se excluye la clase de arranque `*Application` de la medición de cobertura; no se excluye código funcional. Los DTO y controladores sí se miden.



La entrega y sus evidencias se encuentran en `entrega/`.



## Pruebas del JavaScript propio



Con Node 22: `npm ci --ignore-scripts` y `npm test`. Los 11 casos cubren formularios, listas, comentarios, texto HTML escapado, errores de API y sesión. c8 genera `coverage/lcov.info` para SonarQube. La ejecución de Jenkins incluye estas pruebas.
