# Trazabilidad: requisito → caso → resultado → defecto

Ejecución del 30/11/2026 contra la imagen `sbp-qa-20261120-syh6:1.0`. Los casos CP-xx están en `PLAN-PRUEBAS.md`. La columna "Automatizado" indica el feature que lo cubre: API-1 `edad-asegurable`, API-2 `requisito-medico`, API-3 `beneficiarios`, API-4 `permisos-roles`, UI-1 `ingreso-cotizacion`, UI-2 `radicacion`, UI-3 `boton-radicar`, UI-4 `bandeja-estado`.

| Requisito (ESPEC) | Caso | Resultado | Defecto | Automatizado |
|---|---|---|---|---|
| 4.1 Edad mínima 18 (actuarial) | CP-01 | Falla | D-01 | API-1 `edad-asegurable` |
| 4.1 Edad máxima 65 (actuarial) | CP-02 | Falla | D-02 | API-1 `edad-asegurable` |
| 4.1 Regla de los seis meses | CP-03 | Pasa | — | API-1 `edad-asegurable` |
| 4.1 Edad más plazo ≤ 75 | CP-04 | Falla | D-03 | API-1 `edad-asegurable` |
| 4.2 Valor asegurado y plazo | CP-05 | Pasa | — | No |
| 4.2 / 3 Pantalla permite el valor máximo | (exploratorio) | Falla | D-08 | No |
| 6 Datos mal formados; 7 Errores sin detalle interno | CP-06 | Falla | D-04 | No |
| 4.3 Cálculo de prima | CP-07 | Pasa | — | UI-1 `ingreso-cotizacion` (ejemplo de la especificación) |
| 4.4 Requisito médico | CP-08 | Falla | D-05 | API-2 `requisito-medico` |
| 4.5 Porcentajes de beneficiarios suman 100 | CP-09 | Falla | D-06 | API-3 `beneficiarios` |
| 4.5 Beneficiarios: cantidad, duplicados, asegurado, parentesco | CP-10 | Pasa | — | No |
| 4.6 Cúmulo por asegurado | CP-11 | Pasa | — | No |
| 4.7 No se eliminan solicitudes | exploratorio (`DELETE` → 405) | Pasa | D-11 (formato) | No |
| 5 Flujo de estados con exámenes | CP-12 | Falla | D-07 | No |
| 5 Estados finales y motivo | CP-13 | Pasa | — | No |
| 2 y 5 Permisos por rol | CP-14 | Falla | D-09 | API-4 `permisos-roles` |
| 2 Aislamiento entre asesores (404) | CP-14 | Pasa | — | API-4 `permisos-roles` |
| 6.4 Bandeja: paginación, filtros, alcance | CP-15 | Pasa | — | UI-4 `bandeja-estado` (filtro por documento) |
| 3 Radicar solo tras cotización exitosa | (UI) | Pasa | — | UI-3 `boton-radicar` |
| 3 / 6.3 Radicación completa desde la pantalla | (UI) | Pasa | — | UI-2 `radicacion` |
| 7 Bandeja P95 < 800 ms con 20 usuarios | Escenario JMeter | **Falla: P95 27.536 ms** | D-10 | `performance/bandeja.jmx` |

## Resultado de las ejecuciones

| Qué | Pasa | Falla |
|---|---|---|
| Casos de diseño (15) | 7 | 8 |
| Pruebas automatizadas (29 ejecuciones de 8 casos) | 22 | 7 (cada una detecta un defecto) |
| Rendimiento | | 1 (no cumple) |

Los 8 casos que fallan tienen defecto asociado. Los 7 fallos automatizados se deben a D-01, D-02, D-03, D-05, D-06 y D-09 (dos ejemplos). D-04, D-07, D-08 y D-11 se encontraron explorando; D-10 con JMeter.

## Cobertura de la matriz de riesgo

| Riesgo | Casos | Quedó cubierto |
|---|---|---|
| R1 Asegurabilidad por edad | CP-01 a CP-04 | Sí, con 4 defectos |
| R2 Requisito médico | CP-08, CP-12 | Sí, con 2 defectos |
| R3 Estados y permisos | CP-12 a CP-14 | Sí, con 2 defectos |
| R4 Beneficiarios | CP-09, CP-10 | Sí, con 1 defecto |
| R5 Cotización y tarifa | CP-05, CP-07 | Sí, sin defectos |
| R6 Cúmulo | CP-11 | Sí (manual), sin defectos |
| R7 Errores y seguridad | CP-06 | Parcial: con 2 defectos (D-04, D-11) |
| R8 Bandeja | CP-15, JMeter | Sí, con 1 defecto |
| R9 Pantalla | UI-1 a UI-4, exploratorio | Parcial, con 1 defecto |

## Lo que no se probó
- Seguridad avanzada (inyección, fuerza bruta, expiración del token), según el enunciado.
- Navegadores distintos de Chromium y dispositivos móviles.
- Concurrencia de escritura (dos asesores sobre el mismo asegurado a la vez), la regla de cúmulo bajo carga y la persistencia tras reiniciar el contenedor.
- El rendimiento de las demás pantallas y endpoints.

---

# Dictamen

**No se puede liberar a producción.**

Hay cinco defectos que impiden la salida porque afectan el dinero o el control de la compañía:

1. **D-09 (crítico):** el asesor puede aprobar sus propias solicitudes. La separación entre quien vende y quien suscribe no existe.
2. **D-07 y D-05:** se aprueban pólizas sin los exámenes médicos exigidos. Un fumador de 38 años con 400 M queda con examen básico y, por D-07, puede aprobarse sin ninguno.
3. **D-02 y D-03:** se asegura a mayores de 65 años de edad actuarial y con plazos que superan los 75. El error de edad es el riesgo que el enunciado señala como el más caro.
4. **D-06:** se registran beneficiarios cuyos porcentajes suman menos de 100.
5. **D-10:** la bandeja tarda 27,5 s en el P95 con 20 suscriptores, frente a un máximo de 0,8 s. En el cierre de mes el área de suscripción no podría trabajar.

Lo que sí funciona, según la ejecución: cálculo de prima y tasas por tramo, regla de los seis meses, valor asegurado y plazo, cúmulo entre asesores (incluida la liberación al anular), motivo de 10 caracteres, estados finales, aislamiento entre asesores, autenticación y que no se puede borrar una solicitud.

**Condiciones para liberar:**
- Corregir D-09, D-07, D-05, D-06, D-02 y D-10 (todos P1) y repetir la suite y el escenario JMeter.
- Corregir D-03, D-01, D-04 y D-08 antes de la siguiente entrega, o aceptar el riesgo por escrito (D-03 permite plazos más allá de los 75 años, por lo que lo recomiendo también antes de salir).
- Dejar la suite nocturna en verde como criterio de salida. Hoy está en rojo a propósito.

**Confianza del dictamen.** Alta en los defectos de reglas (reproducidos por API, con respuesta literal). Media en la causa del rendimiento: el síntoma está medido, pero la causa es una hipótesis sin acceso al código.

