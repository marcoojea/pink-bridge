# Probar Pink Bridge con VoiceOver

Unos 20 minutos, en un Mac con Safari. Sirve para comprobar lo que las pruebas automáticas no pueden: si lo que se oye se entiende. No hace falta saber usar VoiceOver.

Puedes usar la [demo pública](https://marcoojea.github.io/pink-bridge/?lang=es), aunque no deja analizar ni guardar. Para probarlo todo, arranca la herramienta en local con `docker compose up --build` y abre <http://127.0.0.1:8080>.

## Antes de empezar

- Enciende y apaga VoiceOver con **Cmd + F5** (en portátiles, puede hacer falta **Fn + Cmd + F5**).
- **VO** significa **Control + Opción** a la vez.
- En Safari, activa «Pulsar Tabulador para resaltar cada ítem de una página web», en Ajustes › Avanzado.

| Teclas            | Qué hace                                |
| ----------------- | --------------------------------------- |
| VO + flecha dcha. | Lee lo siguiente                        |
| VO + Cmd + H      | Salta al siguiente título               |
| VO + U            | Lista de títulos, enlaces y zonas       |
| Tab               | Pasa al siguiente enlace, botón o campo |
| VO + Espacio      | Pulsa el elemento                       |
| Control           | Calla la voz                            |

Hazlo sin mirar la pantalla siempre que puedas. Si te pierdes, eso ya es un resultado: apúntalo.

## Recorrido

1. **Entrada.** Abre la página y pulsa Tab. Debe decir «Saltar al contenido». Púlsalo y sigue leyendo: debes estar en el contenido, no en el menú.
2. **Títulos.** Abre VO + U y busca los títulos. ¿Se entiende la página solo con ellos?
3. **Error del formulario.** Deja la dirección vacía y pulsa «Revisar». Debe llevarte al campo y leer el error.
4. **Progreso.** Pulsa «Ver un ejemplo». ¿Te enteras de que está trabajando y de que ha terminado, sin hacer nada?
5. **Resultados.** ¿Queda claro cuántos problemas hay y por cuál empezar?
6. **Filtro.** Abre «Más opciones» y cambia «Gravedad» a «Crítico». Debe anunciar cuántos problemas muestra ahora.
7. **Detalle.** Pulsa un problema de la lista. ¿Dice si está abierto o cerrado, y sabes dónde acaba el detalle? Pulsa Escape: debes volver al mismo botón.
8. **Guardar.** Abre «Apuntar mi seguimiento», cambia el estado y guarda. ¿Anuncia que se ha guardado?
9. **Idioma.** Pulsa «English». La voz debe pasar a una inglesa, no leer inglés con acento español.
10. **Comparar.** En «Revisiones», compara dos. ¿Se entiende qué es nuevo y qué sigue igual?

## Qué apuntar

Para cada paso: **bien**, **confuso** o **bloqueado**, y qué oíste. Con frases sueltas basta, por ejemplo: «4, confuso: no me enteré de que había terminado».

Abre una [incidencia](https://github.com/marcoojea/pink-bridge/issues/new) con la lista. Una prueba con alguien que use lector de pantalla a diario vale mucho más que esta, y sigue haciendo falta.
