# language: es
@api @R2 @riesgo-alto
Característica: Requisito médico (especificación 4.4)
  Se evalúan 5 reglas en orden; aplica la primera que se cumpla.

  Esquema del escenario: Tabla de decisión del requisito médico
    Dado un asegurado de <edad> años de edad actuarial, fumador "<fuma>"
    Cuando asesor.ana cotiza <valor> a 10 años
    Entonces el requisito médico es <requisito>

    Ejemplos:
      | edad | fuma | valor     | requisito | regla |
      | 35   | no   | 100000000 | NINGUNO   | 5     |
      | 45   | no   | 100000000 | NINGUNO   | 5     |
      | 46   | no   | 100000000 | BASICO    | 4     |
      | 38   | no   | 301000000 | BASICO    | 4     |
      | 38   | sí   | 300000000 | NINGUNO   | 5     |
      | 38   | sí   | 400000000 | COMPLETO  | 3     |
      | 46   | no   | 801000000 | COMPLETO  | 2     |
      | 56   | no   | 100000000 | COMPLETO  | 1     |
