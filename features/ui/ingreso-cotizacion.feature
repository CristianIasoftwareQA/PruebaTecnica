# language: es
@ui @R5 @riesgo-medio
Característica: Ingreso y cotización de un asesor
  Escenario: Un asesor ingresa y cotiza el ejemplo de la especificación
    Dado que asesor.ana abre la pantalla de ingreso
    Cuando ingresa con asesor.ana y su clave
    Entonces ve la pantalla de cotización con el usuario "asesor.ana (Asesor)"
    Cuando completa los datos de un asegurado nuevo de 35 años de edad actuarial
    Y elige un valor asegurado de 100000000 a 10 años
    Y cotiza
    Entonces la cotización muestra edad 35, prima anual "168.000", prima mensual "14.840" y requisito "Ninguno"
