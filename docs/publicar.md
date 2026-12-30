# Publicar Pink Bridge en internet

Con esto cualquiera puede escribir la dirección de su web y ver la revisión, sin instalar nada. Hace falta una cuenta de Google con tarjeta. Tardarás unos 15 minutos.

## Cuánto cuesta

Cloud Run regala cada mes una cantidad de uso que, con los límites que trae Pink Bridge (50 revisiones al día y una sola copia encendida), debería bastar. Cuando nadie lo usa, se apaga. Dos cosas pueden costar céntimos: guardar la imagen si pasa de 0,5 GB y el tráfico de salida. Por eso conviene poner un tope de gasto. Precios: <https://cloud.google.com/run/pricing>.

## Pasos

1. Entra en <https://console.cloud.google.com> con tu cuenta y crea un proyecto, por ejemplo `pink-bridge`.
2. Activa la facturación del proyecto cuando te lo pida. Los datos de la tarjeta solo se escriben ahí.
3. En **Facturación → Presupuestos y alertas**, crea un presupuesto de 1 € para ese proyecto. Un presupuesto normal **avisa, no corta**. Si te ofrece un tope de gasto para Cloud Run, actívalo; tampoco es instantáneo.
4. Abre <https://shell.cloud.google.com>, elige tu proyecto y pega esta línea:

   ```bash
   git clone https://github.com/marcoojea/pink-bridge; bash pink-bridge/deploy/google-cloud.sh
   ```

5. Al terminar verás la dirección pública. El propio script hace una revisión de prueba y te dice si algo falla.

## Después

- **Actualizar:** `cd pink-bridge && git pull && bash deploy/google-cloud.sh`.
- **Cambiar el máximo diario:** `gcloud run services update pink-bridge --region europe-southwest1 --update-env-vars PINK_BRIDGE_PUBLIC_PER_DAY=20`.
- **Quitarlo de internet:** `gcloud run services delete pink-bridge --region europe-southwest1`.

Qué guarda, qué limita y qué no hace el servicio está en [Servicio público](referencia.md#servicio-público).
