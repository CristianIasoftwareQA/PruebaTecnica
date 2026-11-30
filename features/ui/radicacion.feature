# language: es
@ui @R4 @riesgo-alto
Característica: Radicación de una solicitud desde la pantalla
  Escenario: Un asesor cotiza, registra un beneficiario y radica
    Dado que asesor.ana tiene sesión iniciada en el cotizador
    Cuando completa los datos de un asegurado nuevo de 35 años de edad actuarial
    Y elige un valor asegurado de 100000000 a 10 años
    Y cotiza
    Y registra un beneficiario con 100 por ciento
    Y radica la solicitud
    Entonces ve el mensaje de solicitud radicada
    Y la solicitud de ese asegurado existe en estado RADICADA
