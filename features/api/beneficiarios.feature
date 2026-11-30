# language: es
@api @R4 @riesgo-alto
Característica: Beneficiarios (especificación 4.5)
  Los porcentajes de los beneficiarios deben sumar exactamente 100.

  Esquema del escenario: Radicar con distintos porcentajes de beneficiarios
    Cuando asesor.ana radica una solicitud con beneficiarios de "<porcentajes>" por ciento
    Entonces el resultado esperado es "<esperado>"

    Ejemplos:
      | porcentajes | esperado                      |
      | 100         | 201                           |
      | 50,50       | 201                           |
      | 50,40       | 422 BENEFICIARIOS_INVALIDOS   |
      | 60,60       | 422 BENEFICIARIOS_INVALIDOS   |
