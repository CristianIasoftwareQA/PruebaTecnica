# Defectos encontrados

Sistema: solicitudes de seguro de vida, versión 1.0 (imagen `sbp-qa-20261120-syh6:1.0`). Ejecución del 30/11/2026.
Referencia: `ESPECIFICACION-SISTEMA.md` (ESPEC). Los defectos se numeran DEF-xx; las decisiones de `DECISIONES.md` se numeran D-xx. Todos los defectos son reproducibles; los que tienen prueba automatizada indican el comando.

**Cómo leer los pasos.** "Token de X" es el campo `token` de `POST /api/sesion` con `{"usuario":"X","clave":"Vida2026*"}`. Todas las peticiones llevan `Authorization: Bearer <token>` y `Content-Type: application/json`. Las fechas de nacimiento de los ejemplos valen para el 30/11/2026; la suite las calcula sola respecto a hoy.

**Escalas.** Severidad (qué tan grave es el daño): **Alta** compromete dinero o el control de la compañía, o incumple un requisito de la especificación; **Media** rechaza negocio válido o es un problema de seguridad básica o de pantalla; **Baja** es de formato o cosmético. Prioridad (qué tan pronto se corrige): P1 antes de liberar, P2 en la siguiente entrega, P3 cuando haya capacidad.

## Resumen

| ID | Defecto | Severidad | Prioridad | Prueba automatizada |
|---|---|---|---|---|
| DEF-09 | El asesor puede cambiar estados reservados a suscripción, incluso aprobar | Alta | P1 | Sí |
| DEF-05 | Fumador con más de 300 M no recibe requisito COMPLETO | Alta | P1 | Sí |
| DEF-07 | Se aprueba sin exámenes cuando el requisito es BASICO o COMPLETO | Alta | P1 | No |
| DEF-06 | Beneficiarios que suman menos de 100 se aceptan | Alta | P1 | Sí |
| DEF-02 | Se asegura a mayores de 65 años de edad actuarial | Alta | P1 | Sí |
| DEF-10 | La bandeja no cumple el rendimiento (P95 27,5 s frente a 0,8 s) | Alta | P1 | JMeter |
| DEF-03 | No se valida edad más plazo menor o igual a 75 | Alta | P2 | Sí |
| DEF-01 | Se rechaza a asegurados de 17 años 6 meses (actuarial 18) | Media | P2 | Sí |
| DEF-04 | Error 500 con detalles internos ante fecha mal formada o cuerpo vacío | Media | P2 | No |
| DEF-08 | El campo Valor asegurado corta el valor máximo permitido | Media | P2 | No |
| DEF-13 | El login no limita los intentos fallidos | Media | P2 | `complementarias/seguridad.js` |
| DEF-12 | La pantalla no se adapta a celular (tablas desbordan) | Media | P3 | `npm run test:compat` |
| DEF-14 | Faltan cabeceras de seguridad HTTP | Media | P3 | `complementarias/seguridad.js` |
| DEF-15 | Los nombres no tienen límite de longitud ni filtro de caracteres de control | Baja | P3 | `complementarias/seguridad.js` |
| DEF-11 | 404 y 405 sin el formato de error de la API | Baja | P3 | No |

---

## DEF-09 El asesor puede cambiar estados reservados a suscripción
- **Requisito:** ESPEC 2 y 5. El asesor solo puede anular las suyas en RADICADA. Cualquier otro cambio es del suscriptor y debe responder `403 SIN_PERMISO`.
- **Datos:** `asesor.ana`, una solicitud nueva suya (documento sintético).
- **Pasos:**
  1. Con el token de asesor.ana, `POST /api/solicitudes` con una solicitud válida. Anotar el `id`.
  2. Con el mismo token, `PATCH /api/solicitudes/{id}/estado` con `{"estado":"EN_ESTUDIO"}`.
  3. Con el mismo token, `PATCH` con `{"estado":"APROBADA"}` (sobre una solicitud cuyo requisito sea NINGUNO).
  4. Con el token de suscriptor.carla pasar otra solicitud de Ana a EN_ESTUDIO y luego, con el token de Ana, `PATCH` con `{"estado":"ANULADA","motivo":"Motivo de prueba"}`.
- **Esperado:** `403 SIN_PERMISO` en los pasos 2, 3 y 4.
- **Obtenido:** `200` en los tres: la solicitud pasa a EN_ESTUDIO, luego a APROBADA, y la de EN_ESTUDIO queda ANULADA. El historial registra el cambio a nombre de `asesor.ana`.
- **Impacto:** quien vende puede aprobar su propia solicitud y saltarse el estudio de suscripción.
- **Evidencia:** `npx playwright test --project=api -g "Quién puede cambiar"` falla en los ejemplos 1 y 2 (`RADICADA → EN_ESTUDIO` y `EN_ESTUDIO → ANULADA` por asesor.ana). Respuesta del paso 2: `"estado":"EN_ESTUDIO"`, `"historial":[…{"estado":"EN_ESTUDIO","usuario":"asesor.ana"}]`.
- **Severidad:** Alta. **Prioridad:** P1 (el más grave de todos: se salta el control de suscripción).

## DEF-05 Fumador con valor asegurado mayor que 300 M no recibe requisito COMPLETO
- **Requisito:** ESPEC 4.4, regla 3. Es también el caso de referencia del enunciado (38 años, fumador, 400 M, aceptado con examen médico completo).
- **Datos:** edad actuarial 38 (nacido 1988-11-30), fumador, valor 400.000.000, plazo 10.
- **Pasos:** `POST /api/cotizaciones` con `{"fechaNacimiento":"1988-11-30","fumador":true,"valorAsegurado":400000000,"plazoAnios":10}`.
- **Esperado:** `requisitoMedico: "COMPLETO"`.
- **Obtenido:** `"requisitoMedico":"BASICO"` (prima anual 1.008.000, correcta). Con 301.000.000 también da BASICO. Sin fumar y con 801.000.000 sí da COMPLETO (regla 2 funciona).
- **Impacto:** el fumador de alto valor se aprueba con exámenes básicos. Combinado con DEF-07 puede aprobarse sin ellos.
- **Evidencia:** `npx playwright test --project=api -g "Tabla de decisión"` falla en el ejemplo 6 (`38, sí, 400000000, COMPLETO`).
- **Severidad:** Alta. **Prioridad:** P1.

## DEF-07 Se aprueba sin exámenes cuando el requisito médico es BASICO o COMPLETO
- **Requisito:** ESPEC 5. EN_ESTUDIO → APROBADA solo con requisito NINGUNO o exámenes ya recibidos; si no, `409 TRANSICION_INVALIDA`.
- **Datos:** asegurado de 51 años (nacido 1975-01-01), no fumador, 100.000.000, plazo 10: requisito BASICO.
- **Pasos:**
  1. Token de asesor.ana: `POST /api/solicitudes` con esos datos.
  2. Token de suscriptor.carla: `PATCH /api/solicitudes/{id}/estado` con `{"estado":"EN_ESTUDIO"}` → 200.
  3. Mismo token: `PATCH` con `{"estado":"APROBADA"}` sin haber pasado por PENDIENTE_EXAMENES.
- **Esperado:** `409 TRANSICION_INVALIDA`; `examenesRecibidos` sigue en `false`.
- **Obtenido:** `200`, estado APROBADA y `examenesRecibidos: false`. Visto con una solicitud de 51 años (BASICO) y con otra de 38 años fumador de 400 M (BASICO por DEF-05).
- **Impacto:** se aprueban pólizas sin los exámenes que exige la suscripción.
- **Evidencia:** respuesta del paso 3: `"estado":"APROBADA","examenesRecibidos":false,"requisitoMedico":"BASICO"`. No está automatizada (fuera de los 4 casos de API pedidos); `PLAN-PRUEBAS.md` CP-12.
- **Severidad:** Alta. **Prioridad:** P1.

## DEF-06 Beneficiarios cuyos porcentajes suman menos de 100 se aceptan
- **Requisito:** ESPEC 4.5. Los porcentajes suman exactamente 100. Caso de referencia del enunciado: 50 % y 40 %, devuelta al asesor.
- **Datos:** dos beneficiarios, 50 % y 40 % (documentos 52123456 y 52123457).
- **Pasos:** token de asesor.ana, `POST /api/solicitudes` con asegurado nuevo y esos dos beneficiarios.
- **Esperado:** `422 BENEFICIARIOS_INVALIDOS`.
- **Obtenido:** `201`, solicitud RADICADA con porcentajes 50 y 40. Con 60 % y 60 % (suma 120) sí rechaza: solo falla el caso "menos de 100".
- **Impacto:** póliza con 10 % del valor asegurado sin beneficiario asignado.
- **Evidencia:** `npx playwright test --project=api -g "Radicar con distintos porcentajes"` falla en el ejemplo 3 (`50,40`).
- **Severidad:** Alta. **Prioridad:** P1.

## DEF-02 Se asegura a mayores de 65 años de edad actuarial
- **Requisito:** ESPEC 4.1. Edad actuarial entre 18 y 65; fuera de rango `422 EDAD_FUERA_DE_RANGO`. Caso de referencia: 65 años y 7 meses al cotizar, rechazado.
- **Datos:** nacido 1961-04-30 (65 años 7 meses, edad actuarial 66), no fumador, 150.000.000, plazo 5. También nacido 1961-05-30 (65 años 6 meses).
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones` con esos datos. Repetir con `POST /api/solicitudes`.
- **Esperado:** `422 EDAD_FUERA_DE_RANGO`.
- **Obtenido:** `200` con `"edadActuarial":66` (cotización) y `201` al radicar. Con 65 años 5 meses (actuarial 65) responde 200, correcto.
- **Hipótesis:** el límite superior se compara con los años cumplidos (65) y no con la edad actuarial (66). Misma causa probable que DEF-01.
- **Impacto:** se emiten pólizas a personas fuera del rango asegurable.
- **Evidencia:** `npx playwright test --project=api -g "Cotizar según la edad"` falla en el ejemplo 4 (`65 años 6 meses`).
- **Severidad:** Alta. **Prioridad:** P1.

## DEF-10 La bandeja no cumple el requisito de rendimiento
- **Requisito:** ESPEC 7. P95 menor que 800 ms con 20 suscriptores concurrentes y el volumen de operación (4.000 solicitudes).
- **Datos:** 4.000 solicitudes (`node performance/cargar-datos.js 4000`), 20 usuarios `suscriptor.carla`, 120 s.
- **Pasos:** ejecutar `performance/bandeja.jmx` (ver `performance/README.md`).
- **Esperado:** P95 menor que 800 ms.
- **Obtenido:** **P95 = 27.536 ms**, mediana 27.523 ms, 0,71 peticiones/s, 0 % de errores. Una petición sola tarda 1.403 a 1.412 ms, con cualquier tamaño de página o filtro; 20 en paralelo tardan 28 s (se atienden de una en una).
- **Impacto:** en el cierre de mes, los 20 suscriptores esperan cerca de 28 s por pantalla.
- **Evidencia:** `performance/resultados-estadisticas.json`, `performance/README.md`.
- **Severidad:** Alta. **Prioridad:** P1.

## DEF-03 No se valida que la edad más el plazo no supere 75
- **Requisito:** ESPEC 4.1. Si no: `422 EDAD_PLAZO_EXCEDE`.
- **Datos:** A) nacido 1971-05-30 (edad actuarial 56), plazo 20 (suma 76). B) nacido 1961-12-01 (edad actuarial 65), plazo 15 (suma 80).
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones` y `POST /api/solicitudes`.
- **Esperado:** `422 EDAD_PLAZO_EXCEDE`.
- **Obtenido:** `200` y `201`. El código `EDAD_PLAZO_EXCEDE` nunca apareció en ninguna prueba. Con 55 + 20 = 75 responde 200, correcto.
- **Impacto:** pólizas cuyo plazo termina después de los 75 años del asegurado.
- **Evidencia:** `npx playwright test --project=api -g "Cotizar según la edad"` falla en el ejemplo 8 (`55 años 6 meses, plazo 20`).
- **Severidad:** Alta. **Prioridad:** P2.

## DEF-01 Se rechaza a asegurados de 17 años 6 meses
- **Requisito:** ESPEC 4.1. La edad actuarial suma 1 con seis meses o más desde el cumpleaños: 17 años 6 meses es 18 y es asegurable.
- **Datos:** nacido 2009-05-30 (17 años 6 meses), no fumador, 100.000.000, plazo 5.
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones`.
- **Esperado:** `200` con `"edadActuarial":18`.
- **Obtenido:** `422 EDAD_FUERA_DE_RANGO`. Con 17 años 5 meses también responde 422, correcto. Con 18 años 5 meses da edad 18, correcto.
- **Impacto:** se pierde negocio válido (sin riesgo financiero).
- **Evidencia:** `npx playwright test --project=api -g "Cotizar según la edad"` falla en el ejemplo 2 (`17 años 6 meses`).
- **Severidad:** Media. **Prioridad:** P2.

## DEF-04 Error 500 con detalles internos ante datos mal formados
- **Requisito:** ESPEC 6 (fecha que no sea AAAA-MM-DD: `400 DATOS_INVALIDOS`) y ESPEC 7 (los errores no exponen detalles internos).
- **Datos:** `fechaNacimiento` = `"20-08-1991"`; o cuerpo `{}` en cotizaciones.
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones` con `{"fechaNacimiento":"20-08-1991","fumador":false,"valorAsegurado":100000000,"plazoAnios":10}`. Igual en `POST /api/solicitudes` con `fechaNacimiento` `"20/08/1991"`.
- **Esperado:** `400 {"codigo":"DATOS_INVALIDOS","mensaje":"…"}`.
- **Obtenido:** `500 {"error":"error interno: tarifador.calcularEdad: parsing time \"20-08-1991\" as \"2006-01-02\": cannot parse \"20-08-1991\" as \"2006\""}`. Revela el nombre de un componente interno (`tarifador.calcularEdad`) y el lenguaje. El cuerpo no tiene la forma `{codigo, mensaje}`.
- **Impacto:** fuga de información interna y respuesta inconsistente.
- **Evidencia:** respuesta anterior, literal. No automatizada.
- **Severidad:** Media. **Prioridad:** P2.

## DEF-08 El campo Valor asegurado de la pantalla corta el valor máximo
- **Requisito:** ESPEC 4.2 (hasta 2.000.000.000, 10 dígitos). ESPEC 3 (pantalla de cotización).
- **Datos:** usuario asesor.ana, fecha de nacimiento 1991-11-30, valor 2000000000.
- **Pasos:** iniciar sesión como asesor.ana, abrir `/cotizador.html`, escribir una fecha de nacimiento, escribir `2000000000` en Valor asegurado, pulsar Cotizar.
- **Esperado:** el campo conserva 2.000.000.000 y cotiza ese valor.
- **Obtenido:** el campo queda en `200000000` (9 dígitos; tiene `maxlength="9"`) sin mensaje alguno y cotiza prima anual `$ 320.000`, que corresponde a 200 M. Cualquier valor desde 1.000.000.000 hasta 2.000.000.000 es imposible de ingresar.
- **Impacto:** el asesor cotiza y radica por 10 veces menos del valor que quiso, sin enterarse.
- **Evidencia:** `evidencia/DEF-08-valor-asegurado-truncado.png`.
- **Severidad:** Media. **Prioridad:** P2.

## DEF-11 Los errores 404 y 405 no tienen el formato de la API
- **Requisito:** ESPEC 6. Los errores tienen la forma `{"codigo":"…","mensaje":"…"}`.
- **Pasos:** token de suscriptor.carla. `GET /api/solicitudes/SOL-000001` y `DELETE /api/solicitudes/SOL-000001`.
- **Esperado:** JSON con `codigo` y `mensaje`.
- **Obtenido:** `404` con texto `404 page not found` y `405` con texto `Method Not Allowed` (sin JSON). No expone información interna; el comportamiento de no borrar sí es correcto (ESPEC 4.7).
- **Severidad:** Baja. **Prioridad:** P3.

---

## DEF-13 El login no limita los intentos fallidos
- **Requisito:** no está en la especificación. Es una práctica básica de seguridad: sin límite, una clave se puede adivinar por fuerza bruta.
- **Datos:** usuario `asesor.ana`, 30 claves incorrectas seguidas.
- **Pasos:** `POST /api/sesion` 30 veces con claves distintas y erróneas; después una vez con la clave correcta.
- **Esperado:** bloqueo temporal, retardo creciente o `429` tras unos pocos intentos.
- **Obtenido:** 30 respuestas `401` iguales y sin demora; el ingreso correcto posterior responde `200`.
- **Impacto:** las claves de los usuarios se pueden probar sin límite. Con 120 asesores y claves de patrón común (`Vida2026*`), el riesgo es real.
- **Evidencia:** `node complementarias/seguridad.js`, verificación SEG-05.
- **Severidad:** Media. **Prioridad:** P2.

## DEF-12 La pantalla no se adapta a celulares
- **Requisito:** no está en la especificación. Se probó en celular por pedido del QA (compatibilidad).
- **Datos:** pantalla de 393 px de ancho (Pixel 5). La suite de UI en Android falla en los 4 escenarios; en iPhone 13, Firefox y Safari pasan.
- **Pasos:** abrir `/cotizador.html` y `/bandeja.html` con una pantalla de 393 px; ejecutar `npm run test:compat`.
- **Esperado:** el contenido cabe en el ancho de la pantalla.
- **Obtenido:** las tablas no se reducen: la de beneficiarios mide 987 px y la de la bandeja 642 px en una pantalla de 393 px. La página tiene desplazamiento horizontal. En Chrome para Android la emulación reduce el zoom, y la prueba no logra pulsar «Cotizar» (el clic queda interceptado por otros elementos).
- **Impacto:** un asesor que use celular ve la pantalla muy reducida o cortada. Si no se usa celular, el impacto es bajo.
- **Alcance de la evidencia:** medido con emulación de dispositivo; no se verificó en un teléfono real.
- **Evidencia:** `evidencia/DEF-12-android-cotizador.png`, `evidencia/DEF-12-bandeja-celular.png`.
- **Severidad:** Media. **Prioridad:** P3.

## DEF-14 Faltan cabeceras de seguridad HTTP
- **Requisito:** no está en la especificación; es una práctica básica de seguridad web.
- **Pasos:** `GET /` y `POST /api/sesion`, revisar las cabeceras de respuesta.
- **Esperado:** `X-Content-Type-Options: nosniff`, `X-Frame-Options` o `frame-ancestors`, `Content-Security-Policy` y `Cache-Control: no-store` en la respuesta que entrega el token.
- **Obtenido:** ninguna de las cuatro. Solo aparece `nosniff` en las respuestas 405.
- **Impacto:** la pantalla puede incrustarse en otra página (clickjacking), no hay política contra scripts ajenos y la respuesta con el token puede quedar en cachés.
- **Evidencia:** `node complementarias/seguridad.js`, verificación SEG-19.
- **Severidad:** Media. **Prioridad:** P3.

## DEF-15 Los nombres no tienen límite de longitud ni filtro de caracteres de control
- **Requisito:** no está en la especificación. Es validación de entrada básica.
- **Datos:** `asegurado.nombres` con 100.000 caracteres; otro con `\u0000\u0001`.
- **Pasos:** `POST /api/solicitudes` con asesor.ana.
- **Esperado:** `400 DATOS_INVALIDOS`.
- **Obtenido:** `201`; las dos solicitudes quedan guardadas. La pantalla muestra el texto sin ejecutarlo (se comprobó XSS en la bandeja: no se ejecuta, SEG-20).
- **Impacto:** datos basura o enormes en el almacén y en la bandeja; no hay ejecución de código.
- **Evidencia:** `node complementarias/seguridad.js`, verificaciones SEG-14 y SEG-15.
- **Severidad:** Baja. **Prioridad:** P3.

---
## Observaciones que no son defectos (sin clasificar)
- Un documento de beneficiario de 4 u 11 dígitos responde `400 DATOS_INVALIDOS`; la especificación dice `422 BENEFICIARIOS_INVALIDOS`. Asumo que es una variación aceptable (S-03 del plan). Conviene que el equipo de producto lo confirme.
- Una fecha de nacimiento futura devuelve `422 EDAD_FUERA_DE_RANGO`. La especificación no la define.
- Un asesor que consulta por el documento de otro asesor recibe lista vacía (200). Es coherente con "para él no existen".
- Los tokens dejan de ser válidos al reiniciar el contenedor (las sesiones viven en memoria). La especificación no lo define; la suite pide un token nuevo en cada prueba, por lo que no le afecta.
- El token no tiene vencimiento visible (es una cadena aleatoria de 32 caracteres) y no hay forma de cerrar sesión en la API. No se probó la caducidad por tiempo.
- Un cuerpo de 5 MB al login se rechazó con 400 en la última corrida. En una corrida anterior la petición no recibió respuesta; conviene vigilar el límite de tamaño de los cuerpos.




