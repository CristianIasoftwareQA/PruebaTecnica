# language: es
@ui @R3 @riesgo-alto
Característica: Bandeja del suscriptor
  Escenario: El suscriptor pasa una solicitud radicada a En estudio
    Dado una solicitud radicada por asesor.ana para un asegurado nuevo
    Y que suscriptor.carla tiene sesión iniciada en la bandeja
    Cuando busca el documento de esa solicitud
    Y cambia esa solicitud a EN_ESTUDIO
    Entonces ve el aviso "Solicitud {id} quedó en estado En estudio."
    Y la bandeja muestra esa solicitud en estado "En estudio"
