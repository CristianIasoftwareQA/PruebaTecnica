# QA — Sistema de solicitudes de seguro de vida (Cóndor Vida)

Suite automatizada con **Playwright + Gherkin (playwright-bdd)** para la interfaz web y la API REST, y un escenario de rendimiento con **JMeter**.

## Requisitos
- Node.js 20 o superior.
- Docker Desktop, con el sistema bajo prueba corriendo en `http://localhost:8080` (ver `preparacion-previa.md`).
- JMeter 5.6 y Java 17 o superior (solo para el escenario de rendimiento).

## Instalar
```
npm install
npx playwright install chromium firefox webkit
```

## Ejecutar (un solo comando)
```
npm test
```
Genera los tests desde los `.feature` y ejecuta API y UI en paralelo. Tarda unos 30 segundos.

| Comando | Qué hace |
|---|---|
| `npm test` | Todo: 4 casos de API y 4 de UI |
| `npm run test:api` | Solo API |
| `npm run test:ui` | Solo UI |
| `npm run test:compat` | Los mismos 4 escenarios de UI en Firefox, WebKit, Android (Pixel 5) e iPhone 13 |
| `npm run test:complementarias` | Seguridad básica, concurrencia y persistencia (ver más abajo) |
| `npm run report` | Abre el reporte HTML de la última ejecución |

Variables opcionales: `BASE_URL` (por defecto `http://localhost:8080`) y `QA_CLAVE` (clave de los usuarios de prueba; por defecto la del enunciado).

### Resultado esperado hoy
La suite **falla a propósito en 7 pruebas**: cada una detecta un defecto real del sistema (ver `DEFECTOS.md`). Se escribieron contra la especificación, no contra el comportamiento actual, para que el pipeline nocturno quede en rojo hasta que se corrijan. Las otras 22 pasan.

| Prueba que falla | Defecto |
|---|---|
| Edad: 17 años 6 meses (actuarial 18) | DEF-01 |
| Edad: 65 años 6 meses (actuarial 66) | DEF-02 |
| Edad más plazo: 56 + 20 años | DEF-03 |
| Requisito médico: fumador 38 años, 400 M | DEF-05 |
| Beneficiarios 50 % y 40 % | DEF-06 |
| Permisos: el asesor pasa su solicitud a EN_ESTUDIO | DEF-09 |
| Permisos: el asesor anula su solicitud EN_ESTUDIO | DEF-09 |

## Verificaciones complementarias
Decisión D-18: además de los 8 casos obligatorios se verificaron cuatro áreas que el enunciado no pide. Son opcionales y se ejecutan aparte para no cargar el pipeline nocturno principal.

| Qué | Comando | Resultado hoy |
|---|---|---|
| Seguridad básica de la API (20 verificaciones SEG) | `node complementarias/seguridad.js` y `seguridad-ui.js` | 15 pasan, 5 fallan (DEF-04, DEF-13, DEF-14, DEF-15) |
| Concurrencia de escritura (4 verificaciones CON) | `node complementarias/concurrencia.js` | 4 pasan |
| Persistencia tras reiniciar el contenedor (6 verificaciones PER) | `node complementarias/persistencia.js` | 6 pasan |
| Compatibilidad: Firefox, Safari, Android, iPhone | `npm run test:compat` | 12 pasan; los 4 de Android fallan (DEF-12) |

Notas:
- `persistencia.js` ejecuta `docker stop sbp` y `docker start sbp` (no borra el contenedor). Tarda unos 30 segundos porque lee las 4.000 solicitudes antes y después.
- Todas usan asegurados nuevos, igual que la suite principal. La seguridad, la concurrencia y la persistencia crean unas 60 solicitudes por ejecución.
- `npm run test:complementarias` ejecuta las cuatro y resume; sale con error si alguna falla, a propósito.
- El análisis es de nivel básico. No es una prueba de penetración (ver `PLAN-PRUEBAS.md`, "Qué queda fuera").

## Estructura

```
features/api, features/ui   Escenarios en Gherkin (español). Es la documentación viva de cada caso.
steps/                      Pasos que traducen cada frase a código. fixtures.ts crea lo que cada prueba necesita.
pages/                      Page Objects de la interfaz (LoginPage, CotizadorPage, BandejaPage).
api/                        Cliente de la API (SbpApi) y la interpretación del resultado esperado.
models/                     Datos: usuarios, tipos de solicitud, fechas relativas y fábrica de datos sintéticos.
complementarias/            Seguridad, concurrencia y persistencia (scripts de Node sin dependencias).
performance/                Plan JMeter (.jmx) y resumen de resultados.
```

## Cómo obtiene cada prueba sus datos y su sesión

El ambiente es compartido, no se reinicia y no se puede borrar nada. La suite corre cada noche, así que cada prueba debe valer lo mismo sin importar qué dejaron las anteriores.

**Datos**
- **Asegurado nuevo en cada prueba.** `documentoUnico()` (`models/fabrica.ts`) genera un documento de 10 dígitos al azar. Así el cúmulo, la bandeja filtrada por documento y los conteos nunca dependen de ejecuciones anteriores ni de los 30 datos semilla.
- **Fechas relativas a hoy.** `models/fechas.ts` calcula la fecha de nacimiento según la fecha actual en Colombia (UTC-5). "Cumplió 17 años hace 6 meses" da la misma edad actuarial hoy y dentro de un año.
- **Todo dato es sintético.** No hay personas reales.
- **Qué queda en el ambiente.** Las pruebas de radicación crean solicitudes que no se pueden borrar (norma de conservación). Son pocas por ejecución (unas 7 en API y 2 en UI) y el asegurado único evita que se interfieran.
- Las pruebas de cotización y de requisito médico no escriben nada.

**Sesión**
- **API:** cada paso que necesita un usuario llama `POST /api/sesion` y usa su propio token (`SbpApi.iniciarSesion`). No se comparten tokens entre pruebas.
- **UI:** el escenario de ingreso hace el login real por la pantalla. Los demás obtienen el token por API y lo escriben en `sessionStorage` antes de cargar la página (`conSesion` en `steps/fixtures.ts`). Es más rápido y no depende de que la pantalla de ingreso funcione.
- **Credenciales:** la clave sale de `QA_CLAVE` y, si no existe, del valor de prueba del enunciado.

**Independencia:** cada escenario crea lo que usa (solicitud, asegurado, sesión). No hay orden entre pruebas; se verificó ejecutando con 4 workers y con 1 worker con el mismo resultado.

## Integración continua
Un job nocturno puede ejecutar:
```
npm ci
npx playwright install --with-deps chromium
npm test
```
El reporte queda en `playwright-report/`. La suite completa tarda cerca de 30 segundos, bien por debajo del límite de 5 minutos.

## Rendimiento
Ver `performance/README.md`.




