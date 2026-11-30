# language: es
@ui @R9 @riesgo-medio
Característica: Botón Radicar solicitud (especificación 3)
  Se habilita solo después de una cotización exitosa y se deshabilita si cambia un dato de la cotización.

  Escenario: El botón Radicar sigue el estado de la cotización
    Dado que asesor.ana tiene sesión iniciada en el cotizador
    Entonces el botón Radicar solicitud está deshabilitado
    Cuando completa los datos de un asegurado nuevo de 35 años de edad actuarial
    Y elige un valor asegurado de 100000000 a 10 años
    Y cotiza
    Entonces el botón Radicar solicitud está habilitado
    Cuando cambia el valor asegurado a 120000000
    Entonces el botón Radicar solicitud está deshabilitado
