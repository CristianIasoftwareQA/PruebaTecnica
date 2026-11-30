# language: es
@api @R3 @riesgo-alto
Característica: Permisos por rol y estados (especificación 2 y 5)
  El asesor solo anula sus solicitudes en RADICADA. El resto de cambios es del suscriptor.

  Esquema del escenario: Quién puede cambiar el estado de una solicitud
    Dado una solicitud de asesor.ana en estado <previo>
    Cuando <quien> cambia esa solicitud a <nuevo>
    Entonces el resultado esperado es "<esperado>"

    Ejemplos:
      | previo     | quien        | nuevo       | esperado            |
      | RADICADA   | asesor.ana   | EN_ESTUDIO  | 403 SIN_PERMISO     |
      | EN_ESTUDIO | asesor.ana   | ANULADA     | 403 SIN_PERMISO     |
      | RADICADA   | asesor.bruno | ANULADA     | 404 NO_ENCONTRADA   |
      | RADICADA   | asesor.ana   | ANULADA     | 200 estado=ANULADA  |

  Escenario: El suscriptor no puede radicar solicitudes
    Cuando suscriptor.carla intenta radicar una solicitud válida
    Entonces el resultado esperado es "403 SIN_PERMISO"
