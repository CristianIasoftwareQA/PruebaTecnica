# Trazabilidad: requisito → caso → resultado → defecto

Ejecución del 30/11/2026 contra la imagen `sbp-qa-20261120-syh6:1.0`. Los casos CP-xx están en `PLAN-PRUEBAS.md`. La columna "Automatizado" indica el feature que lo cubre: API-1 `edad-asegurable`, API-2 `requisito-medico`, API-3 `beneficiarios`, API-4 `permisos-roles`, UI-1 `ingreso-cotizacion`, UI-2 `radicacion`, UI-3 `boton-radicar`, UI-4 `bandeja-estado`.

| Requisito (ESPEC) | Caso | Resultado | Defecto | Automatizado |
|---|---|---|---|---|
| 4.1 Edad mínima 18 (actuarial) | CP-01 | Falla | DEF-01 | API-1 `edad-asegurable` |
| 4.1 Edad máxima 65 (actuarial) | CP-02 | Falla | DEF-02 | API-1 `edad-asegurable` |
| 4.1 Regla de los seis meses | CP-03 | Pasa | — | API-1 `edad-asegurable` |
| 4.1 Edad más plazo ≤ 75 | CP-04 | Falla | DEF-03 | API-1 `edad-asegurable` |
| 4.2 Valor asegurado y plazo | CP-05 | Pasa | — | No |
| 4.2 / 3 Pantalla permite el valor máximo | (exploratorio) | Falla | DEF-08 | No |
| 6 Datos mal formados; 7 Errores sin detalle interno | CP-06 | Falla | DEF-04 | No |
| 4.3 Cálculo de prima | CP-07 | Pasa | — | UI-1 `ingreso-cotizacion` (ejemplo de la especificación) |
| 4.4 Requisito médico | CP-08 | Falla | DEF-05 | API-2 `requisito-medico` |
| 4.5 Porcentajes de beneficiarios suman 100 | CP-09 | Falla | DEF-06 | API-3 `beneficiarios` |
| 4.5 Beneficiarios: cantidad, duplicados, asegurado, parentesco | CP-10 | Pasa | — | No |
| 4.6 Cúmulo por asegurado | CP-11 | Pasa | — | No |
| 4.7 No se eliminan solicitudes | exploratorio (`DELETE` → 405) | Pasa | DEF-11 (formato) | No |
| 5 Flujo de estados con exámenes | CP-12 | Falla | DEF-07 | No |
| 5 Estados finales y motivo | CP-13 | Pasa | — | No |
| 2 y 5 Permisos por rol | CP-14 | Falla | DEF-09 | API-4 `permisos-roles` |
| 2 Aislamiento entre asesores (404) | CP-14 | Pasa | — | API-4 `permisos-roles` |
| 6.4 Bandeja: paginación, filtros, alcance | CP-15 | Pasa | — | UI-4 `bandeja-estado` (filtro por documento) |
| 3 Radicar solo tras cotización exitosa | (UI) | Pasa | — | UI-3 `boton-radicar` |
| 3 / 6.3 Radicación completa desde la pantalla | (UI) | Pasa | — | UI-2 `radicacion` |
| 7 Bandeja P95 < 800 ms con 20 usuarios | Escenario JMeter | **Falla: P95 27.536 ms** | DEF-10 | `performance/bandeja.jmx` |
| 2 y 6 Autenticación obligatoria, tokens inválidos, sin pistas de usuarios | CP-16 (SEG-01 a SEG-04, SEG-06) | Pasa | — | `complementarias/seguridad.js` |
| (Seguridad) Límite de intentos de login | CP-16 (SEG-05) | Falla | DEF-13 | `complementarias/seguridad.js` |
| 2 Aislamiento entre asesores, sin forzar campos | CP-16 (SEG-07 a SEG-09) | Pasa | — | `complementarias/seguridad.js` |
| (Seguridad) Entradas hostiles: inyección, HTML, traversal, 5 MB | CP-16 (SEG-10 a SEG-13, SEG-20) | Pasa | — | `complementarias/seguridad.js`, `seguridad-ui.js` |
| (Seguridad) Validación de longitud y caracteres de control | CP-16 (SEG-14, SEG-15) | Falla | DEF-15 | `complementarias/seguridad.js` |
| 7 Errores sin detalles internos | CP-16 (SEG-16) | Falla | DEF-04 | `complementarias/seguridad.js` |
| 4.7 No se puede borrar; sin CORS ajeno | CP-16 (SEG-17, SEG-18) | Pasa | — | `complementarias/seguridad.js` |
| (Seguridad) Cabeceras de seguridad HTTP | CP-16 (SEG-19) | Falla | DEF-14 | `complementarias/seguridad.js` |
| 4.6 Cúmulo y 5 estados bajo concurrencia | CP-17 (CON-01 a CON-04) | Pasa | — | `complementarias/concurrencia.js` |
| 1 Los datos se conservan al detener y reiniciar | CP-18 (PER-01 a PER-06) | Pasa | — | `complementarias/persistencia.js` |
| 3 Pantallas en Firefox, Safari e iPhone | CP-19 | Pasa | — | `npm run test:compat` |
| 3 Pantallas en celular Android (393 px) | CP-19 | Falla | DEF-12 | `npm run test:compat` |

## Resultado de las ejecuciones

| Qué | Pasa | Falla |
|---|---|---|
| Casos de diseño (15) | 7 | 8 |
| Pruebas automatizadas (29 ejecuciones de 8 casos) | 22 | 7 (cada una detecta un defecto) |
| Rendimiento | | 1 (no cumple) |
| Verificaciones de seguridad (20) | 15 | 5 |
| Verificaciones de concurrencia (4) | 4 | 0 |
| Verificaciones de persistencia (6) | 6 | 0 |
| Compatibilidad (16 ejecuciones: 4 escenarios × 4 entornos) | 12 | 4 (Android) |

Los 8 casos de diseño que fallan tienen defecto asociado. Los 7 fallos automatizados se deben a DEF-01, DEF-02, DEF-03, DEF-05, DEF-06 y DEF-09 (dos ejemplos). DEF-04, DEF-07, DEF-08 y DEF-11 se encontraron explorando; DEF-10 con JMeter; DEF-12 a DEF-15 con las verificaciones complementarias.

## Cobertura de la matriz de riesgo

| Riesgo | Casos | Quedó cubierto |
|---|---|---|
| R1 Asegurabilidad por edad | CP-01 a CP-04 | Sí, con 4 defectos |
| R2 Requisito médico | CP-08, CP-12 | Sí, con 2 defectos |
| R3 Estados y permisos | CP-12 a CP-14 | Sí, con 2 defectos |
| R4 Beneficiarios | CP-09, CP-10 | Sí, con 1 defecto |
| R5 Cotización y tarifa | CP-05, CP-07 | Sí, sin defectos |
| R6 Cúmulo | CP-11 | Sí (manual), sin defectos |
| R7 Errores y seguridad | CP-06 | Sí, con 2 defectos (DEF-04, DEF-11) |
| R8 Bandeja | CP-15, JMeter | Sí, con 1 defecto |
| R9 Pantalla | UI-1 a UI-4, exploratorio | Parcial, con 1 defecto |
| R10 Seguridad básica | CP-16 | Sí (nivel básico), con 4 defectos (DEF-13, DEF-14, DEF-15 y DEF-04) |
| R11 Concurrencia de escritura | CP-17 | Sí (10 a 30 operaciones simultáneas), sin defectos |
| R12 Persistencia | CP-18 | Sí, sin defectos |
| R13 Compatibilidad | CP-19 | Sí (4 entornos), con 1 defecto (DEF-12) |

## Lo que no se probó
- Pruebas de penetración (fuzzing masivo, fuerza bruta distribuida, análisis de dependencias) y caducidad del token por tiempo.
- Dispositivos reales y navegadores antiguos (se usó emulación).
- Concurrencia a gran escala (se probaron hasta 30 operaciones simultáneas) y caída del servicio en mitad de una escritura.
- El rendimiento de las demás pantallas y endpoints.

---
# Dictamen

**No se puede liberar a producción.**

Hay cinco defectos que impiden la salida porque afectan el dinero o el control de la compañía:

1. **DEF-09 (el más grave):** el asesor puede aprobar sus propias solicitudes. La separación entre quien vende y quien suscribe no existe.
2. **DEF-07 y DEF-05:** se aprueban pólizas sin los exámenes médicos exigidos. Un fumador de 38 años con 400 M queda con examen básico y, por DEF-07, puede aprobarse sin ninguno.
3. **DEF-02 y DEF-03:** se asegura a mayores de 65 años de edad actuarial y con plazos que superan los 75. El error de edad es el riesgo que el enunciado señala como el más caro.
4. **DEF-06:** se registran beneficiarios cuyos porcentajes suman menos de 100.
5. **DEF-10:** la bandeja tarda 27,5 s en el P95 con 20 suscriptores, frente a un máximo de 0,8 s. En el cierre de mes el área de suscripción no podría trabajar.

Lo que sí funciona, según la ejecución: cálculo de prima y tasas por tramo, persistencia de los datos al reiniciar, cúmulo e ids bajo concurrencia, ausencia de inyección y de XSS en pantalla, regla de los seis meses, valor asegurado y plazo, cúmulo entre asesores (incluida la liberación al anular), motivo de 10 caracteres, estados finales, aislamiento entre asesores, autenticación y que no se puede borrar una solicitud.

**Seguridad, concurrencia y compatibilidad (nivel básico).** No encontré defectos que impidan liberar por sí solos. La autenticación, el aislamiento entre asesores, las entradas hostiles y la persistencia funcionan. Quedan por corregir DEF-13 (sin límite de intentos de login), DEF-14 (cabeceras), DEF-15 (nombres sin límite) y DEF-12 (celular Android). DEF-13 conviene tenerlo antes de salir: las claves de los asesores se pueden probar sin límite.

**Condiciones para liberar:**
- Corregir DEF-09, DEF-07, DEF-05, DEF-06, DEF-02 y DEF-10 (todos P1) y repetir la suite y el escenario JMeter.
- Corregir DEF-13 y DEF-03 antes de salir; DEF-01, DEF-04, DEF-08, DEF-12, DEF-14 y DEF-15 en la siguiente entrega o aceptar el riesgo por escrito.
- Dejar la suite nocturna en verde como criterio de salida. Hoy está en rojo a propósito.

**Confianza del dictamen.** Alta en los defectos de reglas (reproducidos por API, con respuesta literal). Media en la causa del rendimiento: el síntoma está medido, pero la causa es una hipótesis sin acceso al código.




