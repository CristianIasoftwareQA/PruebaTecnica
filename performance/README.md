# Rendimiento de la bandeja de solicitudes

**Requisito (especificación 7 y enunciado 6):** `GET /api/solicitudes` responde en menos de 800 ms en el percentil 95 con 20 suscriptores consultándola al mismo tiempo y con el volumen de operación (unas 4.000 solicitudes vigentes).

**Resultado: NO CUMPLE.** P95 = **27.536 ms** (34 veces el límite). Defecto DEF-10 en `DEFECTOS.md`.

## Escenario (`bandeja.jmx`)
| Elemento | Valor |
|---|---|
| Usuarios concurrentes | 20 (`suscriptor.carla`), cada uno con su propia sesión |
| Rampa de subida | 5 s |
| Duración | 120 s |
| Pausa entre consultas | 0,5 s |
| Petición medida | `GET /api/solicitudes?pagina=<1..200 al azar>&tamano=20` |
| Verificaciones | código 200 y que la respuesta incluya `"elementos"` |
| Volumen de datos | 4.000 solicitudes (`cargar-datos.js` llevó el ambiente de 80 a 4.000) |

Se elige la página al azar entre 1 y 200 para tocar todo el conjunto de datos y no solo las primeras filas. El login se hace una vez por usuario y no entra en la medición de la bandeja (se reporta aparte).

## Resultados (`resultados-estadisticas.json`)
| Petición | Muestras | Errores | Media | Mediana | P90 | **P95** | P99 | Máx | Peticiones/s |
|---|---|---|---|---|---|---|---|---|---|
| GET bandeja | 104 | 0 % | 24.637 ms | 27.523 ms | 27.534 ms | **27.536 ms** | 27.539 ms | 27.539 ms | 0,71 |
| POST sesión | 20 | 0 % | 9 ms | 7 ms | 10 ms | 43 ms | 45 ms | 45 ms | 4,30 |

La bandeja no devolvió errores, pero es lenta. La mejor muestra tardó 1.405 ms, casi el doble del límite.

## Lectura de los resultados
- **Con un solo usuario ya incumple:** una petición aislada tarda 1,4 s (medido con el servidor en reposo, tres veces seguidas: 1.403 a 1.412 ms).
- **El tiempo no depende de lo que se pide:** `tamano=1`, `tamano=50`, filtrar por documento (2 resultados) o por estado (13 resultados) tardan lo mismo, 1,4 s. La página pedida tampoco cambia el tiempo.
- **Las peticiones se atienden una detrás de otra:** 20 en paralelo tardaron 28 s en total, que es 20 × 1,4 s. Con 20 usuarios cada uno espera a los 19 anteriores, de ahí la mediana de 27,5 s.
- **Hipótesis (no verificada):** el servidor hace un trabajo proporcional a las 4.000 solicitudes en cada consulta, dentro de un bloqueo exclusivo. No se tuvo acceso al código ni a la base de datos, por lo que no puedo confirmar la causa. Lo que sí está medido es el síntoma.
- **Sin datos de comparación:** no medí el tiempo con los 30 solicitudes originales, así que no puedo decir cuánto crece con el volumen.

## Cómo reproducirlo
```
node performance/cargar-datos.js 4000                 # lleva el ambiente al volumen de operación
jmeter -n -t performance/bandeja.jmx -l performance/resultados.jtl -e -o performance/report -Jduracion=120
```
Parámetros opcionales de JMeter: `-Jhost`, `-Jpuerto`, `-Jhilos` (20), `-Jrampa` (5), `-Jduracion` (120 s), `-Jclave`.
(En Windows, si `jmeter` no está en el PATH, usar `%LOCALAPPDATA%\Programs\JMeter\bin\jmeter.bat`.)

## Límites de esta medición
- JMeter y el sistema corren en la misma máquina. Eso resta recursos al sistema, pero el servidor usó menos del 1 % de CPU en reposo y el tiempo constante de 1,4 s apunta a una espera interna y no a falta de máquina.
- Una sola corrida de 120 s. Con una latencia tan por encima del límite no hace falta repetirla para concluir, pero sí para comparar tras una corrección.
- Los datos de carga son sintéticos y homogéneos (valores y plazos rotados, un solo beneficiario). El ambiente de operación real puede tener solicitudes más pesadas.
- No se midieron otros endpoints ni escrituras bajo carga.


