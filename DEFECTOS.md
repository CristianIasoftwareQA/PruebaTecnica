# Defectos encontrados

Sistema: solicitudes de seguro de vida, versión 1.0 (imagen `sbp-qa-20261120-syh6:1.0`). Ejecución del 30/11/2026.
Referencia: `ESPECIFICACION-SISTEMA.md` (ESPEC). Todos los defectos son reproducibles; los que tienen prueba automatizada indican el comando.

**Cómo leer los pasos.** "Token de X" es el campo `token` de `POST /api/sesion` con `{"usuario":"X","clave":"Vida2026*"}`. Todas las peticiones llevan `Authorization: Bearer <token>` y `Content-Type: application/json`. Las fechas de nacimiento de los ejemplos valen para el 30/11/2026; la suite las calcula sola respecto a hoy.

**Escalas.** Severidad: Crítica (compromete control o dinero sin salida), Alta (pólizas mal tarifadas o mal aprobadas), Media (rechaza negocio válido o expone información), Baja (cosmético o de formato). Prioridad: P1 corregir antes de liberar, P2 corregir en la siguiente entrega, P3 cuando haya capacidad.

## Resumen

| ID | Defecto | Severidad | Prioridad | Prueba automatizada |
|---|---|---|---|---|
| D-09 | El asesor puede cambiar estados reservados a suscripción, incluso aprobar | Crítica | P1 | Sí |
| D-05 | Fumador con más de 300 M no recibe requisito COMPLETO | Alta | P1 | Sí |
| D-07 | Se aprueba sin exámenes cuando el requisito es BASICO o COMPLETO | Alta | P1 | No |
| D-06 | Beneficiarios que suman menos de 100 se aceptan | Alta | P1 | Sí |
| D-02 | Se asegura a mayores de 65 años de edad actuarial | Alta | P1 | Sí |
| D-10 | La bandeja no cumple el rendimiento (P95 27,5 s frente a 0,8 s) | Alta | P1 | JMeter |
| D-03 | No se valida edad más plazo menor o igual a 75 | Alta | P2 | Sí |
| D-01 | Se rechaza a asegurados de 17 años 6 meses (actuarial 18) | Media | P2 | Sí |
| D-04 | Error 500 con detalles internos ante fecha mal formada o cuerpo vacío | Media | P2 | No |
| D-08 | El campo Valor asegurado corta el valor máximo permitido | Media | P2 | No |
| D-11 | 404 y 405 sin el formato de error de la API | Baja | P3 | No |

---

## D-09 El asesor puede cambiar estados reservados a suscripción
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
- **Severidad:** Crítica. **Prioridad:** P1.

## D-05 Fumador con valor asegurado mayor que 300 M no recibe requisito COMPLETO
- **Requisito:** ESPEC 4.4, regla 3. Es también el caso de referencia del enunciado (38 años, fumador, 400 M, aceptado con examen médico completo).
- **Datos:** edad actuarial 38 (nacido 1988-11-30), fumador, valor 400.000.000, plazo 10.
- **Pasos:** `POST /api/cotizaciones` con `{"fechaNacimiento":"1988-11-30","fumador":true,"valorAsegurado":400000000,"plazoAnios":10}`.
- **Esperado:** `requisitoMedico: "COMPLETO"`.
- **Obtenido:** `"requisitoMedico":"BASICO"` (prima anual 1.008.000, correcta). Con 301.000.000 también da BASICO. Sin fumar y con 801.000.000 sí da COMPLETO (regla 2 funciona).
- **Impacto:** el fumador de alto valor se aprueba con exámenes básicos. Combinado con D-07 puede aprobarse sin ellos.
- **Evidencia:** `npx playwright test --project=api -g "Tabla de decisión"` falla en el ejemplo 6 (`38, sí, 400000000, COMPLETO`).
- **Severidad:** Alta. **Prioridad:** P1.

## D-07 Se aprueba sin exámenes cuando el requisito médico es BASICO o COMPLETO
- **Requisito:** ESPEC 5. EN_ESTUDIO → APROBADA solo con requisito NINGUNO o exámenes ya recibidos; si no, `409 TRANSICION_INVALIDA`.
- **Datos:** asegurado de 51 años (nacido 1975-01-01), no fumador, 100.000.000, plazo 10: requisito BASICO.
- **Pasos:**
  1. Token de asesor.ana: `POST /api/solicitudes` con esos datos.
  2. Token de suscriptor.carla: `PATCH /api/solicitudes/{id}/estado` con `{"estado":"EN_ESTUDIO"}` → 200.
  3. Mismo token: `PATCH` con `{"estado":"APROBADA"}` sin haber pasado por PENDIENTE_EXAMENES.
- **Esperado:** `409 TRANSICION_INVALIDA`; `examenesRecibidos` sigue en `false`.
- **Obtenido:** `200`, estado APROBADA y `examenesRecibidos: false`. Visto con una solicitud de 51 años (BASICO) y con otra de 38 años fumador de 400 M (BASICO por D-05).
- **Impacto:** se aprueban pólizas sin los exámenes que exige la suscripción.
- **Evidencia:** respuesta del paso 3: `"estado":"APROBADA","examenesRecibidos":false,"requisitoMedico":"BASICO"`. No está automatizada (fuera de los 4 casos de API pedidos); `PLAN-PRUEBAS.md` CP-12.
- **Severidad:** Alta. **Prioridad:** P1.

## D-06 Beneficiarios cuyos porcentajes suman menos de 100 se aceptan
- **Requisito:** ESPEC 4.5. Los porcentajes suman exactamente 100. Caso de referencia del enunciado: 50 % y 40 %, devuelta al asesor.
- **Datos:** dos beneficiarios, 50 % y 40 % (documentos 52123456 y 52123457).
- **Pasos:** token de asesor.ana, `POST /api/solicitudes` con asegurado nuevo y esos dos beneficiarios.
- **Esperado:** `422 BENEFICIARIOS_INVALIDOS`.
- **Obtenido:** `201`, solicitud RADICADA con porcentajes 50 y 40. Con 60 % y 60 % (suma 120) sí rechaza: solo falla el caso "menos de 100".
- **Impacto:** póliza con 10 % del valor asegurado sin beneficiario asignado.
- **Evidencia:** `npx playwright test --project=api -g "Radicar con distintos porcentajes"` falla en el ejemplo 3 (`50,40`).
- **Severidad:** Alta. **Prioridad:** P1.

## D-02 Se asegura a mayores de 65 años de edad actuarial
- **Requisito:** ESPEC 4.1. Edad actuarial entre 18 y 65; fuera de rango `422 EDAD_FUERA_DE_RANGO`. Caso de referencia: 65 años y 7 meses al cotizar, rechazado.
- **Datos:** nacido 1961-04-30 (65 años 7 meses, edad actuarial 66), no fumador, 150.000.000, plazo 5. También nacido 1961-05-30 (65 años 6 meses).
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones` con esos datos. Repetir con `POST /api/solicitudes`.
- **Esperado:** `422 EDAD_FUERA_DE_RANGO`.
- **Obtenido:** `200` con `"edadActuarial":66` (cotización) y `201` al radicar. Con 65 años 5 meses (actuarial 65) responde 200, correcto.
- **Hipótesis:** el límite superior se compara con los años cumplidos (65) y no con la edad actuarial (66). Misma causa probable que D-01.
- **Impacto:** se emiten pólizas a personas fuera del rango asegurable.
- **Evidencia:** `npx playwright test --project=api -g "Cotizar según la edad"` falla en el ejemplo 4 (`65 años 6 meses`).
- **Severidad:** Alta. **Prioridad:** P1.

## D-10 La bandeja no cumple el requisito de rendimiento
- **Requisito:** ESPEC 7. P95 menor que 800 ms con 20 suscriptores concurrentes y el volumen de operación (4.000 solicitudes).
- **Datos:** 4.000 solicitudes (`node performance/cargar-datos.js 4000`), 20 usuarios `suscriptor.carla`, 120 s.
- **Pasos:** ejecutar `performance/bandeja.jmx` (ver `performance/README.md`).
- **Esperado:** P95 menor que 800 ms.
- **Obtenido:** **P95 = 27.536 ms**, mediana 27.523 ms, 0,71 peticiones/s, 0 % de errores. Una petición sola tarda 1.403 a 1.412 ms, con cualquier tamaño de página o filtro; 20 en paralelo tardan 28 s (se atienden de una en una).
- **Impacto:** en el cierre de mes, los 20 suscriptores esperan cerca de 28 s por pantalla.
- **Evidencia:** `performance/resultados-estadisticas.json`, `performance/README.md`.
- **Severidad:** Alta. **Prioridad:** P1.

## D-03 No se valida que la edad más el plazo no supere 75
- **Requisito:** ESPEC 4.1. Si no: `422 EDAD_PLAZO_EXCEDE`.
- **Datos:** A) nacido 1971-05-30 (edad actuarial 56), plazo 20 (suma 76). B) nacido 1961-12-01 (edad actuarial 65), plazo 15 (suma 80).
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones` y `POST /api/solicitudes`.
- **Esperado:** `422 EDAD_PLAZO_EXCEDE`.
- **Obtenido:** `200` y `201`. El código `EDAD_PLAZO_EXCEDE` nunca apareció en ninguna prueba. Con 55 + 20 = 75 responde 200, correcto.
- **Impacto:** pólizas cuyo plazo termina después de los 75 años del asegurado.
- **Evidencia:** `npx playwright test --project=api -g "Cotizar según la edad"` falla en el ejemplo 8 (`55 años 6 meses, plazo 20`).
- **Severidad:** Alta. **Prioridad:** P2.

## D-01 Se rechaza a asegurados de 17 años 6 meses
- **Requisito:** ESPEC 4.1. La edad actuarial suma 1 con seis meses o más desde el cumpleaños: 17 años 6 meses es 18 y es asegurable.
- **Datos:** nacido 2009-05-30 (17 años 6 meses), no fumador, 100.000.000, plazo 5.
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones`.
- **Esperado:** `200` con `"edadActuarial":18`.
- **Obtenido:** `422 EDAD_FUERA_DE_RANGO`. Con 17 años 5 meses también responde 422, correcto. Con 18 años 5 meses da edad 18, correcto.
- **Impacto:** se pierde negocio válido (sin riesgo financiero).
- **Evidencia:** `npx playwright test --project=api -g "Cotizar según la edad"` falla en el ejemplo 2 (`17 años 6 meses`).
- **Severidad:** Media. **Prioridad:** P2.

## D-04 Error 500 con detalles internos ante datos mal formados
- **Requisito:** ESPEC 6 (fecha que no sea AAAA-MM-DD: `400 DATOS_INVALIDOS`) y ESPEC 7 (los errores no exponen detalles internos).
- **Datos:** `fechaNacimiento` = `"20-08-1991"`; o cuerpo `{}` en cotizaciones.
- **Pasos:** token de asesor.ana, `POST /api/cotizaciones` con `{"fechaNacimiento":"20-08-1991","fumador":false,"valorAsegurado":100000000,"plazoAnios":10}`. Igual en `POST /api/solicitudes` con `fechaNacimiento` `"20/08/1991"`.
- **Esperado:** `400 {"codigo":"DATOS_INVALIDOS","mensaje":"…"}`.
- **Obtenido:** `500 {"error":"error interno: tarifador.calcularEdad: parsing time \"20-08-1991\" as \"2006-01-02\": cannot parse \"20-08-1991\" as \"2006\""}`. Revela el nombre de un componente interno (`tarifador.calcularEdad`) y el lenguaje. El cuerpo no tiene la forma `{codigo, mensaje}`.
- **Impacto:** fuga de información interna y respuesta inconsistente.
- **Evidencia:** respuesta anterior, literal. No automatizada.
- **Severidad:** Media. **Prioridad:** P2.

## D-08 El campo Valor asegurado de la pantalla corta el valor máximo
- **Requisito:** ESPEC 4.2 (hasta 2.000.000.000, 10 dígitos). ESPEC 3 (pantalla de cotización).
- **Datos:** usuario asesor.ana, fecha de nacimiento 1991-11-30, valor 2000000000.
- **Pasos:** iniciar sesión como asesor.ana, abrir `/cotizador.html`, escribir una fecha de nacimiento, escribir `2000000000` en Valor asegurado, pulsar Cotizar.
- **Esperado:** el campo conserva 2.000.000.000 y cotiza ese valor.
- **Obtenido:** el campo queda en `200000000` (9 dígitos; tiene `maxlength="9"`) sin mensaje alguno y cotiza prima anual `$ 320.000`, que corresponde a 200 M. Cualquier valor desde 1.000.000.000 hasta 2.000.000.000 es imposible de ingresar.
- **Impacto:** el asesor cotiza y radica por 10 veces menos del valor que quiso, sin enterarse.
- **Evidencia:** `evidencia/D-08-valor-asegurado-truncado.png`.
- **Severidad:** Media. **Prioridad:** P2.

## D-11 Los errores 404 y 405 no tienen el formato de la API
- **Requisito:** ESPEC 6. Los errores tienen la forma `{"codigo":"…","mensaje":"…"}`.
- **Pasos:** token de suscriptor.carla. `GET /api/solicitudes/SOL-000001` y `DELETE /api/solicitudes/SOL-000001`.
- **Esperado:** JSON con `codigo` y `mensaje`.
- **Obtenido:** `404` con texto `404 page not found` y `405` con texto `Method Not Allowed` (sin JSON). No expone información interna; el comportamiento de no borrar sí es correcto (ESPEC 4.7).
- **Severidad:** Baja. **Prioridad:** P3.

---

## Observaciones que no son defectos (sin clasificar)
- Un documento de beneficiario de 4 u 11 dígitos responde `400 DATOS_INVALIDOS`; la especificación dice `422 BENEFICIARIOS_INVALIDOS`. Asumo que es una variación aceptable (S-03 del plan). Conviene que el equipo de producto lo confirme.
- Una fecha de nacimiento futura devuelve `422 EDAD_FUERA_DE_RANGO`. La especificación no la define.
- Un asesor que consulta por el documento de otro asesor recibe lista vacía (200). Es coherente con "para él no existen".
