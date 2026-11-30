# language: es
@api @R1 @riesgo-alto
Característica: Edad asegurable (especificación 4.1)
  La edad actuarial (años cumplidos más uno si pasaron 6 meses o más) define si se asegura.
  Rango 18 a 65 años y edad más plazo no mayor a 75.

  Esquema del escenario: Cotizar según la edad actuarial y el plazo
    Dado un asegurado que cumplió <anios> años hace <meses> meses
    Cuando asesor.ana cotiza 100000000 a <plazo> años
    Entonces el resultado esperado es "<esperado>"

    Ejemplos: Frontera inferior (18 años)
      | anios | meses | plazo | esperado                  |
      | 17    | 5     | 5     | 422 EDAD_FUERA_DE_RANGO   |
      | 17    | 6     | 5     | edad 18                   |

    Ejemplos: Frontera superior (65 años)
      | anios | meses | plazo | esperado                  |
      | 65    | 5     | 5     | edad 65                   |
      | 65    | 6     | 5     | 422 EDAD_FUERA_DE_RANGO   |

    Ejemplos: Regla de los seis meses
      | anios | meses | plazo | esperado |
      | 35    | 5     | 5     | edad 35  |
      | 35    | 6     | 5     | edad 36  |

    Ejemplos: Edad más plazo no supera 75
      | anios | meses | plazo | esperado                |
      | 55    | 5     | 20    | edad 55                 |
      | 55    | 6     | 20    | 422 EDAD_PLAZO_EXCEDE   |
