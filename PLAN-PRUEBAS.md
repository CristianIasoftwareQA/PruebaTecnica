# Plan de pruebas basado en riesgo — QA-20261120-syh6

Sistema: solicitudes de seguro de vida individual (Cóndor Vida). Referencia: `ESPECIFICACION-SISTEMA.md` v1.0.
Fecha de ejecución: 30/11/2026 (hora Colombia). Todas las edades se calculan contra esa fecha.

## 1. Enfoque

El sistema calcula dinero (primas) y decide a quién se asegura. Un error de cálculo o de regla termina en pólizas mal tarifadas o beneficiarios mal registrados. Por eso priorizo así:

1. Lo que puede producir una póliza equivocada: edad, tarifa, requisito médico, beneficiarios, cúmulo.
2. Lo que controla quién decide: estados y permisos por rol.
3. Lo que afecta la operación diaria: bandeja (volumen y rendimiento).
4. Lo que afecta la imagen pero no el dinero: mensajes y comportamiento de la pantalla.

Técnicas usadas: valores límite, partición de equivalencia, tabla de decisión, transición de estados y adivinanza de errores.

## 2. Matriz de riesgo

Probabilidad (P) e impacto (I) de 1 a 3. Riesgo = P × I. La probabilidad sube donde la regla tiene muchas condiciones o bordes.

| # | Área | Qué puede fallar | P | I | Riesgo | Prioridad |
|---|---|---|---|---|---|---|
| R1 | Asegurabilidad por edad | Mal cálculo de edad actuarial (regla de 6 meses) o bordes 18/65 y edad+plazo ≤ 75: se asegura a quien no se debe | 3 | 3 | 9 | 1 |
| R2 | Requisito médico | Tabla de 5 reglas con orden: se aprueba sin exámenes un riesgo que los exige | 3 | 3 | 9 | 1 |
| R3 | Estados y permisos por rol | Alguien sin autoridad aprueba o anula; se salta un examen exigido | 2 | 3 | 6 | 1 |
| R4 | Beneficiarios | Porcentajes que no suman 100, duplicados, asegurado como beneficiario: reclamaciones mal pagadas | 3 | 3 | 9 | 1 |
| R5 | Cotización y tarifa | Tasa por tramo, recargo fumador, factor de plazo o redondeo erróneos | 2 | 3 | 6 | 2 |
| R6 | Cúmulo por asegurado | Se supera 2.000 M entre asesores o no se libera al anular | 2 | 3 | 6 | 2 |
| R7 | Errores y seguridad | La API muestra detalles internos; datos mal formados provocan 500 | 2 | 2 | 4 | 2 |
| R8 | Bandeja | Lenta con 4.000 solicitudes y 20 usuarios; paginación y filtros incorrectos | 2 | 2 | 4 | 2 |
| R9 | Pantalla (UI) | Campos que impiden valores válidos; botón Radicar habilitado cuando no debe | 2 | 2 | 4 | 3 |
| R10 | Seguridad básica | Acceso sin autenticación, acceso a solicitudes ajenas, entradas hostiles (inyección, HTML), claves adivinables, cabeceras ausentes | 2 | 3 | 6 | 2 |
| R11 | Concurrencia de escritura | Dos asesores superan el cúmulo a la vez; ids repetidos; dos decisiones sobre la misma solicitud | 2 | 3 | 6 | 2 |
| R12 | Persistencia | Se pierden o alteran solicitudes al reiniciar el servicio | 1 | 3 | 3 | 3 |
| R13 | Compatibilidad | La pantalla falla en otros navegadores o en celular | 2 | 2 | 4 | 3 |

### Qué se prueba primero y por qué
R1, R2 y R4 van primero: tienen más condiciones, cada fallo cuesta dinero directo y son fáciles de comprobar por API. Después R3, que decide quién puede aprobar. Luego R5, R6 y R7. Rendimiento y pantalla al final.

### Qué queda fuera
Una primera versión de este plan dejaba fuera la seguridad, la persistencia, la compatibilidad y la concurrencia de escritura porque el enunciado no las pide. El QA decidió incluirlas (ver `DECISIONES.md`, D-18) en un nivel básico, como verificaciones complementarias fuera de los 8 casos automatizados obligatorios (CP-16 a CP-19). Lo que sigue fuera:
- **Pruebas de penetración:** fuzzing masivo, fuerza bruta distribuida, análisis de dependencias, revisión del código.
- **Caducidad del token por tiempo:** requiere esperar o alterar el reloj; solo se verificó el formato y el rechazo de tokens inválidos.
- **Dispositivos reales y navegadores antiguos:** se usa emulación de Chromium, Firefox, WebKit, Android (Pixel 5) y iPhone 13.
- **Concurrencia a gran escala y carga de escritura:** se probaron 10 a 30 operaciones simultáneas, no cientos.
- **Caída del servicio en mitad de una escritura** y copias de seguridad: solo se probó una detención ordenada del contenedor.
- Accesibilidad y estilos.
## 3. Casos de prueba

Convenciones: "hoy" = 30/11/2026. Las fechas de nacimiento se expresan como edad en años y meses a hoy. El resultado es el obtenido en la ejecución manual contra la API.

### CP-01 Edad mínima asegurable
- **Requisito:** ESPEC 4.1 (edad actuarial 18 a 65, 6 meses)
- **Técnica:** valores límite
- **Datos:** A) 17 años 5 meses (nac. 2009-06-30). B) 17 años 6 meses (nac. 2009-05-30). No fumador, 100.000.000, 5 años.
- **Pasos:** `POST /api/cotizaciones` con cada fecha.
- **Esperado:** A) 422 `EDAD_FUERA_DE_RANGO` (actuarial 17). B) 200 con edad actuarial 18.
- **Resultado:** A) pasa. B) **FALLA**: devuelve 422. Defecto DEF-01.

### CP-02 Edad máxima asegurable
- **Requisito:** ESPEC 4.1; caso de referencia del enunciado (65 años y 7 meses, rechazado)
- **Técnica:** valores límite
- **Datos:** A) 65 años 5 meses (nac. 1961-06-30). B) 65 años 6 meses (nac. 1961-05-30). C) 65 años 7 meses (nac. 1961-04-30), 150.000.000, 5 años.
- **Pasos:** `POST /api/cotizaciones`.
- **Esperado:** A) 200 con edad 65. B) y C) 422 `EDAD_FUERA_DE_RANGO` (actuarial 66).
- **Resultado:** A) pasa. B) y C) **FALLAN**: devuelve 200 con edad actuarial 66. Defecto DEF-02.

### CP-03 Regla de los seis meses
- **Requisito:** ESPEC 4.1
- **Técnica:** valores límite
- **Datos:** A) 35 años 6 meses (nac. 1991-05-30). B) 35 años 5 meses y 29 días (nac. 1991-06-01).
- **Pasos:** `POST /api/cotizaciones`.
- **Esperado:** A) edad actuarial 36. B) edad actuarial 35.
- **Resultado:** pasa.

### CP-04 Edad más plazo no supera 75
- **Requisito:** ESPEC 4.1
- **Técnica:** valores límite
- **Datos:** A) edad actuarial 55 (nac. 1971-12-01), plazo 20. B) edad actuarial 56 (nac. 1971-05-30), plazo 20. C) edad actuarial 65 (nac. 1961-12-01), plazo 15.
- **Pasos:** `POST /api/cotizaciones` y `POST /api/solicitudes`.
- **Esperado:** A) 200 (75). B) y C) 422 `EDAD_PLAZO_EXCEDE` (76 y 80).
- **Resultado:** A) pasa. B) y C) **FALLAN** en cotización y en radicación: devuelve 200 y 201. Defecto DEF-03.

### CP-05 Valor asegurado y plazo
- **Requisito:** ESPEC 4.2
- **Técnica:** valores límite y partición de equivalencia
- **Datos:** valor 19.000.000, 20.000.000, 20.500.000, 2.000.000.000, 2.001.000.000. Plazo 4, 5, 20, 25. Edad 35.
- **Pasos:** `POST /api/cotizaciones`.
- **Esperado:** 20 M y 2.000 M aceptados; 19 M, 20,5 M y 2.001 M `VALOR_ASEGURADO_INVALIDO`; plazos 4 y 25 `PLAZO_INVALIDO`.
- **Resultado:** pasa. (La pantalla sí impide ingresar 2.000.000.000: ver DEF-08.)

### CP-06 Datos mal formados y errores seguros
- **Requisito:** ESPEC 6 (400 `DATOS_INVALIDOS`) y 7 (sin detalles internos)
- **Técnica:** adivinanza de errores
- **Datos:** fecha `20-08-1991`; cuerpo vacío `{}`; JSON cortado; valor como texto.
- **Pasos:** `POST /api/cotizaciones` y `POST /api/solicitudes`.
- **Esperado:** 400 `DATOS_INVALIDOS`, sin trazas ni nombres internos.
- **Resultado:** JSON cortado y valor como texto pasan. Fecha mal formada (cotización y radicación) y cuerpo vacío `{}` en cotización **FALLAN**: 500 con el texto `error interno: tarifador.calcularEdad: parsing time ...`. Defecto DEF-04.

### CP-07 Cálculo de prima
- **Requisito:** ESPEC 4.3
- **Técnica:** valores límite por tramo de edad, partición de equivalencia
- **Datos:** edad actuarial 30, 31, 40, 41, 50, 51, 60, 61; 100.000.000; no fumador; plazo 5. Más: ejemplo de la especificación (35, 10 años); fumador 38 años 10 años 400.000.000; plazos 5/10/15/20.
- **Pasos:** `POST /api/cotizaciones`.
- **Esperado:** tasas 1,10 / 1,60 / 2,90 / 5,80 / 9,40; ejemplo 168.000 y 14.840; fumador 1.008.000 y 89.040; factores 1,00 / 1,05 / 1,10 / 1,15.
- **Resultado:** pasa (anual y mensual coinciden con el cálculo manual, incluido el redondeo).

### CP-08 Requisito médico (tabla de decisión)
- **Requisito:** ESPEC 4.4; caso de referencia (38 años, fumador, 400 M, plazo 10: examen completo)
- **Técnica:** tabla de decisión

| Edad actuarial | Valor | Fumador | Regla | Esperado | Resultado |
|---|---|---|---|---|---|
| 56 | 100 M | No | 1 | COMPLETO | pasa |
| 46 | 801 M | No | 2 | COMPLETO | pasa |
| 46 | 800 M | No | 4 | BASICO | pasa |
| 38 | 400 M | Sí | 3 | COMPLETO | **FALLA** (BASICO) |
| 46 | 301 M | Sí | 3 | COMPLETO | **FALLA** (BASICO) |
| 38 | 300 M | Sí | 5 | NINGUNO | pasa |
| 38 | 301 M | No | 4 | BASICO | pasa |
| 46 | 100 M | No | 4 | BASICO | pasa |
| 45 | 100 M | No | 5 | NINGUNO | pasa |
| 35 | 100 M | No | 5 | NINGUNO | pasa |

- **Pasos:** `POST /api/cotizaciones`.
- **Resultado:** **FALLA** la regla 3 (fumador con valor mayor que 300 M). Como consecuencia, una solicitud así se puede aprobar sin exámenes. Defecto DEF-05.

### CP-09 Beneficiarios: porcentajes que no suman 100
- **Requisito:** ESPEC 4.5; caso de referencia (50 % y 40 %, devuelta al asesor)
- **Técnica:** partición de equivalencia
- **Datos:** A) 50 % y 40 % (suma 90). B) 60 % y 60 % (suma 120). C) 100 % con un beneficiario.
- **Pasos:** `POST /api/solicitudes`.
- **Esperado:** A) y B) 422 `BENEFICIARIOS_INVALIDOS`. C) 201.
- **Resultado:** B) y C) pasan. A) **FALLA**: se radica con 201. El sistema rechaza sumas mayores que 100 pero acepta menores. Defecto DEF-06.

### CP-10 Beneficiarios: cantidad, duplicados y asegurado
- **Requisito:** ESPEC 4.5
- **Técnica:** valores límite y adivinanza de errores
- **Datos:** 0, 1, 5 y 6 beneficiarios; beneficiario repetido; asegurado como beneficiario; porcentaje 0 y 101; parentesco inválido; documento de 4, 5, 10 y 11 dígitos.
- **Pasos:** `POST /api/solicitudes`.
- **Esperado:** 0 y 6 rechazados; 1 y 5 (20 % cada uno) aceptados; repetido, asegurado propio, 0 %, 101 % y parentesco inválido rechazados con 422 `BENEFICIARIOS_INVALIDOS`; documentos de 5 y 10 dígitos aceptados.
- **Resultado:** pasa. Observación: documento de 4 u 11 dígitos responde 400 `DATOS_INVALIDOS` y la especificación indica 422 (supuesto S-03).

### CP-11 Cúmulo por asegurado
- **Requisito:** ESPEC 4.6; dato semilla 79845112 (1.850 M)
- **Técnica:** valores límite y transición de estado
- **Datos:** asegurado nuevo: 1.500 M (asesor.ana) + 500 M (asesor.bruno) = 2.000 M; luego 20 M. Después anular la de 1.500 M y repetir los 20 M. Semilla: 200 M sobre 79845112.
- **Pasos:** `POST /api/solicitudes`; `PATCH` a ANULADA.
- **Esperado:** 2.000 M aceptado; 20 M adicionales rechazados con `CUMULO_EXCEDIDO`; tras anular o rechazar, el cupo se libera; 200 M sobre la semilla rechazados.
- **Resultado:** pasa.

### CP-12 Estados: flujo con exámenes
- **Requisito:** ESPEC 5
- **Técnica:** transición de estados
- **Datos:** solicitud con requisito BASICO (nac. 1975-01-01, 100 M, no fumador).
- **Pasos:** suscriptor: RADICADA→EN_ESTUDIO; intentar APROBADA sin exámenes; →PENDIENTE_EXAMENES; intentar APROBADA y RECHAZADA; →EN_ESTUDIO; →APROBADA.
- **Esperado:** el intento de APROBADA sin exámenes da 409 `TRANSICION_INVALIDA`. Desde PENDIENTE_EXAMENES solo se vuelve a EN_ESTUDIO (con `examenesRecibidos` en true) o se anula. Con exámenes recibidos se puede aprobar.
- **Resultado:** el recorrido pendiente→en estudio→aprobada pasa. **FALLA** la aprobación directa sin exámenes: devuelve 200. Defecto DEF-07.

### CP-13 Estados finales y motivo
- **Requisito:** ESPEC 5
- **Técnica:** valores límite (motivo de 10 caracteres) y transición de estados
- **Datos:** motivo de 9 y 10 caracteres; motivo ausente; transiciones inválidas desde RADICADA (APROBADA, RECHAZADA, PENDIENTE_EXAMENES); cambios desde APROBADA, RECHAZADA y ANULADA.
- **Pasos:** `PATCH /api/solicitudes/{id}/estado`.
- **Esperado:** 9 caracteres o ausente → 422 `MOTIVO_REQUERIDO`; 10 → 200; inválidas y finales → 409 `TRANSICION_INVALIDA`; estado desconocido → 400.
- **Resultado:** pasa.

### CP-14 Permisos por rol
- **Requisito:** ESPEC 2 y 5
- **Técnica:** partición de equivalencia por rol
- **Datos:** asesor.ana, asesor.bruno, suscriptor.carla; solicitud de Ana.
- **Pasos:** a) suscriptor radica. b) Bruno consulta o cambia la solicitud de Ana. c) Ana cambia su solicitud RADICADA a EN_ESTUDIO. d) Ana anula su solicitud EN_ESTUDIO. e) Ana aprueba su solicitud.
- **Esperado:** a) 403 `SIN_PERMISO`. b) 404 `NO_ENCONTRADA`. c), d) y e) 403 `SIN_PERMISO` (el asesor solo anula las suyas en RADICADA).
- **Resultado:** a) y b) pasan. c), d) y e) **FALLAN**: el asesor recibe 200 y puede aprobar su propia solicitud. Defecto DEF-09.

### CP-15 Bandeja: paginación, filtros y alcance
- **Requisito:** ESPEC 6.4
- **Técnica:** valores límite y partición de equivalencia
- **Datos:** `tamano` 0, 1, 20, 50, 100; `pagina` 0 y 2; filtro `estado`; filtro `documento` 79845112; asesor y suscriptor.
- **Pasos:** `GET /api/solicitudes`.
- **Esperado:** tamaño por omisión 20; 100 devuelve 50; 0 y página 0 → 400; el asesor solo ve las suyas; el total coincide con la suma de las páginas; sin repetidos; el documento 79845112 devuelve sus 2 solicitudes.
- **Resultado:** pasa.

### Verificaciones complementarias (CP-16 a CP-19)
Se ejecutan con `npm run test:complementarias` y `npm run test:compat`. No cuentan entre los 8 casos automatizados obligatorios (README, sección Complementarias).

### CP-16 Seguridad básica de la API
- **Requisito:** ESPEC 2 (roles), 6 (autenticación y errores), 7 (sin detalles internos); buenas prácticas de seguridad web básicas.
- **Técnica:** partición de equivalencia y adivinanza de errores
- **Datos:** `asesor.ana`, `asesor.bruno`, `suscriptor.carla`; tokens inválidos; cargas de inyección SQL y HTML; nombres de 100.000 caracteres; cuerpo de 5 MB.
- **Pasos:** `node complementarias/seguridad.js` (SEG-01 a SEG-19) y `node complementarias/seguridad-ui.js` (SEG-20).
- **Esperado:** autenticación obligatoria; tokens alterados rechazados; sin pistas de qué usuarios existen; límite de intentos de login; aislamiento entre asesores; entradas hostiles rechazadas o inocuas; sin detalles internos; cabeceras de seguridad básicas; el HTML guardado no se ejecuta en pantalla.
- **Resultado:** 15 de 20 pasan. **FALLAN:** SEG-05 sin límite de intentos (DEF-13); SEG-14 y SEG-15 nombres sin límite ni filtro (DEF-15); SEG-16 error con detalles internos (DEF-04); SEG-19 cabeceras de seguridad (DEF-14).

### CP-17 Concurrencia de escritura
- **Requisito:** ESPEC 4.6 (cúmulo sin importar qué asesor radicó) y 5 (estados finales).
- **Técnica:** adivinanza de errores (condiciones de carrera)
- **Datos:** asegurados nuevos; 10 rondas con dos asesores radicando a la vez 1.200 M cada uno; 10 radicaciones simultáneas de 300 M al mismo asegurado; 30 radicaciones simultáneas; 8 rondas de aprobar y rechazar a la vez.
- **Pasos:** `node complementarias/concurrencia.js` (CON-01 a CON-04).
- **Esperado:** el cúmulo nunca supera 2.000 M; ids únicos y sin pérdidas; solo una de dos decisiones simultáneas gana.
- **Resultado:** pasan las 4. Con el cúmulo en 1.800 M como máximo, 6 de las 10 simultáneas entraron. Nota: las peticiones se procesan de una en una (ver DEF-10), lo que a su vez evita estas carreras.

### CP-18 Persistencia al reiniciar el contenedor
- **Requisito:** ESPEC 1 (los datos se conservan si el contenedor se detiene y se vuelve a iniciar).
- **Técnica:** transición de estados
- **Datos:** 4.096 solicitudes en el ambiente más una solicitud de prueba en PENDIENTE_EXAMENES.
- **Pasos:** `node complementarias/persistencia.js` (PER-01 a PER-06): huella de todas las solicitudes, `docker stop sbp`, `docker start sbp`, huella de nuevo, continuar operando y radicar una nueva.
- **Esperado:** la huella (id, estado, valor, historial, exámenes) es idéntica; se puede seguir operando; la numeración no repite ids.
- **Resultado:** pasan las 6. Los tokens emitidos antes del reinicio dejan de ser válidos (la especificación no lo define).

### CP-19 Compatibilidad de navegadores y celulares
- **Requisito:** ESPEC 3 (pantallas); no hay requisito explícito de navegadores.
- **Técnica:** partición de equivalencia por motor y tamaño de pantalla
- **Datos:** los mismos 4 escenarios de UI de la suite, en Firefox, WebKit (Safari), Android (Pixel 5, 393 px) e iPhone 13.
- **Pasos:** `npm run test:compat`.
- **Esperado:** los 4 escenarios pasan en todos.
- **Resultado:** Firefox, WebKit e iPhone: 12 de 12 pasan. **Android: 4 de 4 fallan** porque las tablas desbordan la pantalla de 393 px (DEF-12).
## 4. Resumen de ejecución

| Resultado | Casos |
|---|---|
| Pasan | CP-03, CP-05, CP-07, CP-10, CP-11, CP-13, CP-15 |
| Fallan | CP-01, CP-02, CP-04, CP-06, CP-08, CP-09, CP-12, CP-14 |
| Complementarias que pasan | CP-17, CP-18 |
| Complementarias que fallan | CP-16 (5 de 20), CP-19 (Android) |

Defectos detectados (DEF-01 a DEF-15): ver `DEFECTOS.md`. Trazabilidad: ver `TRAZABILIDAD.md`.

## 5. Supuestos del plan
- S-01: la fecha del servidor es la fecha de hoy en Colombia (confirmado por `fechaRadicacion` de una solicitud nueva).
- S-02: el requisito de la regla 3 se evalúa antes que la 4 (ambas dan resultado distinto: COMPLETO frente a BASICO).
- S-03: un dato con formato inválido (documento de beneficiario fuera de 5 a 10 dígitos) puede responder 400 o 422. Lo trato como observación, no como defecto.
- S-04: el ambiente es compartido y no se reinicia. Las pruebas automatizadas crean sus propios asegurados con documento único.




