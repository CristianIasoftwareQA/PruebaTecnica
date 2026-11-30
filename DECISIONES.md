# Registro de decisiones — QA-20261120-syh6
Inicio: 16:28 · Fin de la Parte 1: 16:36 · Fin: 17:34

## Supuestos
| # | Supuesto | Por qué lo asumí | Qué cambiaría si es falso |
|---|---|---|---|
| S-01 | La fecha del servidor es la de hoy en Colombia (UTC-5) | La `fechaRadicacion` de una solicitud nueva salió con la fecha y hora locales, con zona -05:00 | Las fechas de nacimiento relativas darían otra edad actuarial; habría que fijar la fecha de cálculo |
| S-02 | "Seis meses o más" se cuenta en meses calendario completos desde el último cumpleaños | Es lo que dice la especificación y el servidor respondió así en los bordes de 5 y 6 meses | Los casos de frontera usarían otro número de meses |
| S-03 | Un documento de beneficiario de 4 u 11 dígitos puede dar 400 o 422; no lo reporto como defecto | La especificación dice 422 en 4.5, pero el formato de campos "inválido" también se define como 400 en la sección 6 | Si debe ser 422, se agrega como defecto de severidad baja |
| S-04 | Los 4 casos de UI y los 4 de API pueden ser Esquemas del escenario con varias filas de datos | El enunciado habla de "casos" y no limita las filas; cada fila usa el mismo flujo | Si se cuenta por fila, serían más de 8 ejecuciones y habría que reducir filas |
| S-05 | Dejar 4.000 solicitudes sintéticas en el ambiente es aceptable | No hay forma de borrarlas y el volumen es parte del requisito de rendimiento | Si el ambiente compartido no admite esa carga, habría que medir en uno aparte |
| S-06 | Usar las claves de prueba del enunciado como valor por defecto no es una fuga | Son credenciales del ambiente de pruebas publicadas en el enunciado, no de producción | En un ambiente real se exigiría `QA_CLAVE` sin valor por defecto |

## Decisiones

### D-01 Playwright Test con BDD (features, steps, models, pages)
- **Tema:** stack
- **Contexto:** el enunciado exige Playwright para UI y API. Yo trabajo normalmente con Gherkin y la estructura features/steps/models/pages.
- **Alternativas consideradas:** (a) Playwright Test puro con specs: menos capas, pero se aleja de la práctica del equipo. (b) Cucumber.js más Playwright: duplica el ejecutor y no aprovecha el paralelismo ni el reporte de Playwright. (c) playwright-bdd: escenarios en Gherkin ejecutados por el ejecutor de Playwright.
- **Decisión:** playwright-bdd.
- **Por qué:** cumple la herramienta obligatoria, corre con un solo comando (`npm test`) y los escenarios en español se leen como el requisito.
- **Consecuencias y trade-offs:** una dependencia más y un paso de generación (`bddgen`) que va dentro del script. Los fallos apuntan al archivo generado además del `.feature`.
- **Dónde se ve:** `playwright.config.ts`, `features/`, `steps/`.

### D-02 Qué probar primero: por riesgo, no por pantalla
- **Tema:** pruebas
- **Contexto:** 120 minutos y un sistema que calcula dinero y decide a quién se asegura.
- **Alternativas consideradas:** (a) recorrer las pantallas en orden: simple, pero deja las reglas de negocio para el final. (b) cubrir cada requisito por igual: no cabe en el tiempo. (c) matriz probabilidad × impacto y empezar por lo más caro.
- **Decisión:** matriz de riesgo de 9 filas; primero edad, requisito médico y beneficiarios (riesgo 9), luego estados y permisos.
- **Por qué:** el contexto del enunciado dice que un error en la edad, la prima o los beneficiarios termina en pólizas mal tarifadas o reclamaciones mal pagadas.
- **Consecuencias y trade-offs:** la pantalla y la bandeja quedaron con menos cobertura. Se acepta porque fallan con menor costo.
- **Dónde se ve:** `PLAN-PRUEBAS.md`, sección 2.

### D-03 Exploración rápida por API antes de automatizar
- **Tema:** proceso
- **Contexto:** hacía falta saber qué falla antes de escribir la suite, para elegir bien los 8 casos.
- **Alternativas consideradas:** (a) automatizar primero y descubrir fallos con la suite: más lento y con más reescritura. (b) explorar con la interfaz: lento para probar muchas fronteras. (c) scripts desechables que llaman a la API.
- **Decisión:** scripts desechables de Node fuera del repositorio.
- **Por qué:** permiten ejecutar unas 120 combinaciones de frontera en minutos.
- **Consecuencias y trade-offs:** esos scripts no se entregan. Cada defecto trae los pasos para reproducirlo y los de mayor riesgo están en la suite. Las exploraciones crearon unas 80 solicitudes de prueba en el ambiente.
- **Dónde se ve:** `PLAN-PRUEBAS.md` (resultados), `DEFECTOS.md`.

### D-04 Qué 4 casos de API y qué 4 de UI automatizar
- **Tema:** pruebas
- **Contexto:** hay que elegir por riesgo; el enunciado pide 4 y 4.
- **Alternativas consideradas:** (a) los que pasan, para tener una suite verde: no aporta. (b) los de menor esfuerzo. (c) los de mayor riesgo que además se puedan automatizar de forma estable.
- **Decisión:** API: edad asegurable (R1), requisito médico (R2), beneficiarios (R4), permisos por rol (R3). UI: ingreso y cotización con el ejemplo de la especificación, radicación completa, botón Radicar y cambio de estado en la bandeja.
- **Por qué:** las cuatro de API son los riesgos 9 y 6 de la matriz; son baratas de ejecutar y precisas. Las de UI cubren el flujo principal de punta a punta (asesor y suscriptor) y la regla de la sección 3 que solo se ve en pantalla.
- **Consecuencias y trade-offs:** el cúmulo (R6) y el flujo de estados con exámenes (CP-12) quedaron solo en pruebas manuales; los dos funcionan o fallan en la API y se repiten con facilidad.
- **Dónde se ve:** `features/api/`, `features/ui/`.

### D-05 Datos aislados: un asegurado nuevo en cada prueba
- **Tema:** datos
- **Contexto:** la suite corre cada noche contra un ambiente compartido que no se reinicia, sin borrar datos y sin acceso a la base. El cúmulo y los filtros dependen de lo que haya.
- **Alternativas consideradas:** (a) usar los datos semilla: se rompen en cuanto alguien radica sobre el mismo asegurado. (b) limpiar al final: no existe la operación. (c) documento aleatorio de 10 dígitos por prueba.
- **Decisión:** `documentoUnico()` genera un documento al azar con prefijo 9.
- **Por qué:** con 10⁹ combinaciones la colisión es casi imposible y no hay nada que limpiar. La suite da el mismo resultado la primera y la milésima vez.
- **Consecuencias y trade-offs:** el ambiente crece con unas 10 solicitudes por noche; se acepta porque la norma de conservación impide borrarlas y la bandeja de pruebas no se usa para decisiones de negocio.
- **Dónde se ve:** `models/fabrica.ts`, README (sección de datos).

### D-06 Fechas de nacimiento calculadas respecto a hoy
- **Tema:** datos
- **Contexto:** la edad actuarial depende de la fecha del día; una fecha fija deja de dar el resultado esperado.
- **Alternativas consideradas:** (a) fechas fijas: la prueba se rompe sola con el paso del tiempo. (b) fijar el reloj del servidor: no se puede. (c) calcular la fecha de nacimiento a partir de "hace N años y M meses" con la fecha de Colombia.
- **Decisión:** `nacidoHace(anios, meses)` en `models/fechas.ts`.
- **Por qué:** el escenario se lee igual ("cumplió 17 años hace 6 meses") y el servidor responde lo mismo cualquier día.
- **Consecuencias y trade-offs:** el borde exacto de "5 meses y 29 días" no se automatiza (se probó a mano en CP-03) porque en fin de mes depende de cómo cuente el servidor. Los bordes automatizados son de 5 y 6 meses.
- **Dónde se ve:** `models/fechas.ts`, `features/api/edad-asegurable.feature`.

### D-07 Sesión: login por API, y por pantalla solo en una prueba
- **Tema:** pruebas
- **Contexto:** cada prueba de UI necesita un usuario con sesión. La app guarda el token en `sessionStorage`.
- **Alternativas consideradas:** (a) iniciar sesión por la pantalla en todas: lento y una falla de login tumba toda la suite. (b) guardar un `storageState` compartido: el token podría vencer entre pruebas y `sessionStorage` no se guarda en el estado. (c) pedir el token a la API en cada prueba y escribirlo en `sessionStorage` antes de cargar la página.
- **Decisión:** (c) para las pruebas de UI; el escenario de ingreso hace el login real por la pantalla. En API cada paso pide su propio token.
- **Por qué:** es rápido, independiente entre pruebas y el login queda cubierto una vez.
- **Consecuencias y trade-offs:** depende de que la app use esas tres claves de `sessionStorage`; si cambia, hay que ajustar una sola fixture.
- **Dónde se ve:** `steps/fixtures.ts` (`conSesion`), `api/SbpApi.ts`.

### D-08 Las pruebas se escriben contra la especificación y fallan por los defectos
- **Tema:** pruebas
- **Contexto:** el sistema tiene defectos. Hay que decidir si la suite pasa o falla con ellos.
- **Alternativas consideradas:** (a) marcar `test.fail()` o `fixme` para dejar la suite verde: oculta el riesgo. (b) escribir el resultado esperado según el comportamiento actual: valida un error. (c) dejar las pruebas en rojo mientras exista el defecto.
- **Decisión:** (c). El README lista cuáles 7 deben fallar y con qué defecto.
- **Por qué:** una suite nocturna roja es la señal correcta de que el sistema no está listo; al corregirlo, la prueba pasa sola.
- **Consecuencias y trade-offs:** el pipeline sale rojo desde el primer día. Hay que aclararlo en el reporte para que no se tome por una suite rota.
- **Dónde se ve:** `README.md` (sección Resultado esperado hoy).

### D-09 Esquemas del escenario para fronteras y tabla de decisión
- **Tema:** diseño
- **Contexto:** las fronteras de edad y la tabla del requisito médico son muchas combinaciones del mismo flujo.
- **Alternativas consideradas:** (a) un escenario por combinación: mucho texto repetido. (b) un ciclo dentro del paso: un solo resultado que oculta cuál fila falla. (c) Esquema del escenario con tabla de Ejemplos.
- **Decisión:** (c).
- **Por qué:** cada fila es una prueba independiente en el reporte, con su nombre, y la tabla se lee como la tabla de la especificación.
- **Consecuencias y trade-offs:** 29 ejecuciones salen de 8 casos. El resultado esperado va en texto (`"422 EDAD_FUERA_DE_RANGO"`) y un traductor lo interpreta; es más simple de leer pero hay que mantener el traductor.
- **Dónde se ve:** `features/api/*.feature`, `api/esperado.ts`.

### D-10 Patrón Page Object con localizadores estables
- **Tema:** patrón
- **Contexto:** la UI se usará en pruebas nocturnas; los selectores frágiles generan falsos fallos.
- **Alternativas consideradas:** (a) selectores directos en los steps: se repiten y rompen en muchos sitios. (b) selectores CSS por posición: frágiles. (c) clase por pantalla con ids, roles y etiquetas accesibles.
- **Decisión:** `LoginPage`, `CotizadorPage` y `BandejaPage`, con `id` (únicos en el HTML), `getByRole` y `getByLabel` (los controles de la bandeja traen etiquetas por solicitud).
- **Por qué:** si cambia un localizador se corrige en un archivo. Las esperas son las automáticas de Playwright (`expect`), sin pausas fijas.
- **Consecuencias y trade-offs:** el sistema no tiene `data-testid`, así que dependo de ids y etiquetas actuales.
- **Dónde se ve:** `pages/`.

### D-11 Escenario de rendimiento
- **Tema:** rendimiento
- **Contexto:** hay que medir la bandeja con 20 suscriptores y el volumen de operación (4.000 solicitudes).
- **Alternativas consideradas:** (a) medir con los 30 datos semilla: no representa la operación. (b) 20 usuarios sin pausa: más severo pero menos realista. (c) 20 usuarios con una pausa de 0,5 s, página al azar y 4.000 solicitudes cargadas por API.
- **Decisión:** (c), 120 s con una rampa de 5 s, un login por usuario fuera de la medición del GET y verificación del código 200 y del contenido de la respuesta. Los percentiles se leen de `statistics.json` del reporte de JMeter.
- **Por qué:** la página al azar toca todo el conjunto de datos y la pausa se parece más al uso de un suscriptor.
- **Consecuencias y trade-offs:** JMeter y el sistema comparten máquina (documentado). El resultado fue 34 veces el límite, así que una medición más fina no cambia la conclusión.
- **Dónde se ve:** `performance/`.

### D-12 Credenciales y configuración por variables de entorno
- **Tema:** seguridad
- **Contexto:** la suite va a un pipeline; las claves no deben quedar fijas en el código del pipeline.
- **Alternativas consideradas:** (a) clave en el código: sencillo, pero mala práctica. (b) archivo `.env` sin versionar: más pasos. (c) variable `QA_CLAVE` con la clave de prueba del enunciado como valor por defecto.
- **Decisión:** (c), más `BASE_URL`; `.env` está en `.gitignore`.
- **Por qué:** la clave es de un ambiente de pruebas publicado en el enunciado y el pipeline puede sobrescribirla como secreto.
- **Consecuencias y trade-offs:** el valor por defecto sigue en el repositorio (S-06).
- **Dónde se ve:** `models/usuarios.ts`, `playwright.config.ts`.

### D-13 Reporte: HTML de Playwright
- **Tema:** stack
- **Contexto:** hace falta un reporte legible de cada ejecución nocturna, sin sumar herramientas que el enunciado no pide.
- **Alternativas consideradas:** (a) solo la salida de consola (`list`): no deja evidencia con trazas ni capturas. (b) reporte HTML de Playwright: viene incluido y guarda trazas y capturas de los fallos.
- **Decisión:** reporte HTML de Playwright, junto con la salida de consola. La suite principal corre en Chromium; otros navegadores se verifican aparte (D-18).
- **Por qué:** cumple lo pedido con lo mínimo explicable; la ejecución dura unos 20 segundos y el reporte incluido alcanza.
- **Consecuencias y trade-offs:** sin tendencias históricas entre ejecuciones nocturnas.
- **Dónde se ve:** `playwright.config.ts`.

### D-14 Una función por endpoint, sin duplicar la API en los pasos
- **Tema:** diseño
- **Contexto:** cuatro features de API llaman a los mismos endpoints.
- **Alternativas consideradas:** (a) llamar `request.post` en cada paso: se repiten rutas, encabezados y lectura de la respuesta. (b) clase cliente por endpoint de la sección 6.
- **Decisión:** `SbpApi` con `iniciarSesion`, `cotizar`, `radicar`, `cambiarEstado` y `listar`; devuelve `{status, body}` sin lanzar errores por códigos 4xx.
- **Por qué:** las pruebas de error (422, 403) son el caso normal; deben poder leer la respuesta.
- **Consecuencias y trade-offs:** una capa más, pero pequeña (unas 40 líneas).
- **Dónde se ve:** `api/SbpApi.ts`.

### D-15 Severidad en tres niveles y prioridad aparte
- **Tema:** proceso
- **Contexto:** hay 15 defectos de importancia muy distinta y hay que decidir cuáles impiden liberar.
- **Alternativas consideradas:** (a) cuatro niveles de severidad (con "Crítica"): destaca el peor defecto, pero la diferencia con "Alta" es una opinión difícil de defender. (b) tres niveles con un criterio de una línea cada uno. (c) una regla numérica de impacto × probabilidad por defecto: coherente con la matriz de riesgo, pero añade 15 cálculos que justificar.
- **Decisión:** (b). Alta: compromete dinero o el control de la compañía, o incumple un requisito de la especificación. Media: rechaza negocio válido o es un problema de seguridad básica o de pantalla. Baja: formato o cosmético. La prioridad (P1, P2 o P3) se define aparte: P1 impide liberar.
- **Por qué:** es una escala que se explica en una frase y se puede aplicar igual a un defecto nuevo en la sustentación. Separar severidad de prioridad permite destacar DEF-09 (el más grave) por su prioridad sin inventar un cuarto nivel.
- **Consecuencias y trade-offs:** la severidad sigue siendo criterio del QA; negocio podría subir DEF-01 (se pierden ventas) o DEF-13 (claves sin límite de intentos). La prioridad P1 queda para seis defectos de severidad Alta (DEF-09, 05, 07, 06, 02 y 10); DEF-03 es Alta pero P2.
- **Dónde se ve:** `DEFECTOS.md` (escalas y tabla resumen), `TRAZABILIDAD.md` (dictamen).

### D-16 Lo que decidí no hacer
- **Tema:** otro
- **Contexto:** el enunciado dice que no se espera modificar el sistema, pruebas de seguridad avanzadas ni más casos automatizados de los indicados.
- **Decisión:** no modifiqué el sistema; no automaticé en la suite principal el cúmulo ni el flujo de estados con exámenes; no hice pruebas de penetración (fuzzing masivo, fuerza bruta distribuida, análisis de dependencias, caducidad del token por tiempo); no probé dispositivos reales, navegadores antiguos ni concurrencia a gran escala. Seguridad básica, persistencia, compatibilidad y concurrencia de escritura se incluyeron después, por D-18.
- **Por qué:** respeto el alcance y el tiempo. Lo que quedó fuera está en el plan y en la trazabilidad, con su razón.
- **Dónde se ve:** `PLAN-PRUEBAS.md` sección 2; `TRAZABILIDAD.md`.
### D-17 Uso de asistente de IA
- **Tema:** proceso
- **Contexto:** el enunciado permite usar IA y evalúa que yo pueda explicar y defender todo lo que entrego.
- **Alternativas consideradas:** (a) no usar IA: más lento y sin ventaja clara. (b) delegarle también las decisiones: no podría defenderlas. (c) usarla como apoyo técnico y decidir yo.
- **Decisión:** (c). Las decisiones son mías, basadas en la guía del enunciado y en el criterio de QA (qué probar, qué automatizar, severidad, dictamen y ampliación de alcance). La IA apoyó la escritura del código y la detección de localizadores.
- **Por qué:** acelera lo repetitivo (código de pruebas y localizadores) y deja la responsabilidad del análisis en mí.
- **Consecuencias y trade-offs:** debo poder recorrer sin ayuda cada parte (ver "Recorrido para la sustentación").
- **Dónde se ve:** esta sección y el recorrido para la sustentación.

### D-18 Ampliar el alcance: seguridad básica, persistencia, concurrencia y compatibilidad
- **Tema:** proceso
- **Contexto:** la primera versión del plan dejaba fuera la seguridad avanzada, la persistencia tras reiniciar el contenedor, la compatibilidad entre navegadores y celulares y la concurrencia de escritura, porque el enunciado no las pide. Quedó tiempo disponible y el QA consideró que esas áreas dan garantías que el dictamen necesita: un sistema que decide a quién se asegura debe ser seguro, no perder datos y soportar usuarios simultáneos.
- **Alternativas consideradas:** (a) mantenerlas fuera, como pedía el alcance mínimo: entrega más corta, pero un dictamen sin evidencia en seguridad. (b) pruebas de seguridad avanzadas (fuzzing, penetración): excede el nivel que puedo explicar y defender y el enunciado las excluye. (c) un nivel básico y explicable en las cuatro áreas, como verificaciones complementarias separadas de los 8 casos obligatorios.
- **Decisión:** (c). La decisión la toma el QA, con el tiempo que quedaba de la prueba. Se agregaron CP-16 a CP-19: seguridad básica (20 verificaciones), concurrencia (4), persistencia (6) y compatibilidad en Firefox, WebKit, Android e iPhone (los mismos 4 escenarios de UI).
- **Por qué:** cada una es barata de ejecutar y reproducir, y se entiende sin herramientas nuevas: scripts de Node con `fetch` y proyectos adicionales de Playwright. Dejan evidencia concreta: 4 defectos nuevos (DEF-12 a DEF-15) y áreas que se confirman sanas (persistencia, concurrencia, aislamiento, XSS).
- **Consecuencias y trade-offs:**
  - La suite principal no cambia: `npm test` sigue con los 4 casos de API y los 4 de UI en Chromium, y respeta el límite de no automatizar más casos de los indicados.
  - Las complementarias se ejecutan aparte (`npm run test:complementarias`, `npm run test:compat`). No van al pipeline nocturno principal para no alargarlo, y `persistencia.js` detiene y vuelve a iniciar el contenedor (no lo borra), por lo que no conviene correrlo en un ambiente compartido en uso.
  - Crean unas 60 solicitudes por ejecución, que no se pueden borrar.
  - El nivel es básico: no es una prueba de penetración. La emulación de dispositivos no sustituye a un teléfono real.
- **Dónde se ve:** `complementarias/`, `playwright.config.ts` (proyectos `ui-firefox`, `ui-webkit`, `ui-android`, `ui-iphone`), `PLAN-PRUEBAS.md` (CP-16 a CP-19), `DEFECTOS.md` (DEF-12 a DEF-15).
## Lo que dejé fuera y por qué
- **Cúmulo y flujo de estados con exámenes en la suite automatizada:** quedaron fuera de los 4 casos de API por riesgo; el cúmulo se verifica además bajo concurrencia (CON-01 a CON-03) y el flujo está en `PLAN-PRUEBAS.md` CP-12.
- **Pruebas de penetración y caducidad del token por tiempo:** el nivel elegido es básico (D-18).
- **Dispositivos reales y navegadores antiguos:** se usó emulación.
- **Concurrencia a gran escala y caída del servicio en mitad de una escritura:** se probaron hasta 30 operaciones simultáneas y una detención ordenada.
- **Medición de rendimiento comparativa (30 frente a 4.000 solicitudes):** no medí el estado inicial antes de cargar los datos, por lo que no sé cómo crece el tiempo con el volumen.
- **Gherkin con tablas de datos externas:** se añadirían si el equipo lo pide.
## Si tuviera más tiempo
1. Automatizar cúmulo y el flujo de estados con exámenes (CP-11, CP-12), y pasar las verificaciones de seguridad a un job semanal del pipeline.
2. Medir el rendimiento con 30, 1.000 y 4.000 solicitudes para saber cómo crece, y repetir tras la corrección.
3. Agregar etiquetas por riesgo en el pipeline para ejecutar primero los casos de riesgo alto.
4. Añadir `data-testid` a la pantalla junto con el equipo de desarrollo.
5. Una prueba de contrato del formato de error (`{codigo, mensaje}`) para todos los endpoints.

## Recorrido para la sustentación
1. **Qué hice primero y por qué:** leí la especificación, armé la matriz de riesgo (R1 a R9) y exploré la API con scripts para ver dónde falla.
2. **Cómo se corre:** `npm test` genera los tests desde los `.feature` (`bddgen`) y Playwright los ejecuta en paralelo.
3. **Cómo está armado un caso:** el `.feature` dice qué se prueba; el `step` lo traduce; la `page` o el `SbpApi` hablan con el sistema; `models` genera los datos.
4. **Por qué no se rompe de noche:** cada prueba crea su asegurado con documento nuevo, las fechas se calculan respecto a hoy, y cada una pide su propia sesión.
5. **Por qué la suite sale roja:** siete pruebas detectan defectos reales, a propósito.
6. **Qué defecto es el más grave y por qué:** DEF-09, el asesor puede aprobar sus propias solicitudes.
7. **Qué más verifiqué y por qué (D-18):** seguridad básica, concurrencia, persistencia y compatibilidad, con tiempo sobrante y fuera de los 8 casos obligatorios.
8. **Qué dice el rendimiento:** P95 de 27,5 s frente a 0,8 s; una petición sola ya tarda 1,4 s; 20 en paralelo se atienden en fila.
9. **Si me piden un cambio en vivo:** agregar una fila de datos es editar la tabla de Ejemplos de un `.feature`; un caso nuevo es un `.feature` y, si hace falta, un paso en `steps/`.






