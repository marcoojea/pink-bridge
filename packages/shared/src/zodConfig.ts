import { z } from "zod";

// Zod compila validadores con `new Function`. La política de contenido del servicio público no permite
// evaluar texto como código, y sin esto el navegador lo anota como error. Debe cargarse antes que los esquemas.
z.config({ jitless: true });
