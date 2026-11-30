# Registro de decisiones — QA-20261120-syh6
Inicio: 16:28 · Fin de la Parte 1: <pendiente> · Fin: <pendiente>

## Supuestos
| # | Supuesto | Por qué lo asumí | Qué cambiaría si es falso |
|---|---|---|---|

## Decisiones

### D-01 Playwright Test con BDD (features, steps, models, pages)
- **Tema:** stack
- **Contexto:** el enunciado exige Playwright para UI y API. El candidato trabaja habitualmente con Gherkin y estructura features/steps/models/pages.
- **Alternativas consideradas:** (a) Playwright Test puro con specs: menos capas, pero se aleja de la práctica habitual del equipo. (b) Cucumber.js más Playwright: duplica el runner y no usa el paralelismo ni el reporte nativos. (c) playwright-bdd: escribe los escenarios en Gherkin y los ejecuta con el runner de Playwright.
- **Decisión:** playwright-bdd.
- **Por qué:** cumple la herramienta obligatoria, un solo comando (`npm test`) y los escenarios en español leen como el requisito.
- **Consecuencias y trade-offs:** una dependencia más y un paso de generación (`bddgen`) incluido en el script.
- **Dónde se ve:** playwright.config.ts, features/, steps/.

## Lo que dejé fuera y por qué

## Si tuviera más tiempo
