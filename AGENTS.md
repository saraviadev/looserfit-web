# REGLA DE AUTOMATIZACIÓN LOCAL PROACTIVA (LOOSERFIT & GLOBAL)

## DIRECTIVA OBLIGATORIA DEL USUARIO:
1. **Ejecución Automática Proactiva:**
   Cuando el usuario solicite ver, probar, inspeccionar o verificar cualquier sección, endpoint o flujo en local:
   - **NUNCA** le pidas al usuario que abra terminales ni que ejecute comandos manualmente (`npm run dev`, `npm start`, etc.).
   - **SIEMPRE** levantá vos mismo los servidores en segundo plano utilizando `run_command` con `IsDaemon: true` (Backend en `http://localhost:3000` y Frontend en `http://localhost:5173`).
   - Verificá que los procesos y puertos respondan correctamente.
   - Entregá directamente los enlaces locales (`http://localhost:5173/...`) listos para que el usuario haga click y pruebe en su navegador.

2. **Cero Fricción:**
   Cualquier script, verificación de base de datos, prueba de frontend o backend que deba ejecutarse, ejecutala directamente con tus herramientas sin pedirle al usuario que lo haga manualmente.

3. **Estética de Diseño Limpia y Natural (PROHIBIDO EL NEÓN Y ESTÉTICA "IA"):**
   - **NUNCA** agregues efectos de neón, bordes brillantes/fosforescentes, resplandores (`box-shadow` de colores brillantes o `radial-gradient` luminosos), barridos de brillo (`shimmer`), anillos pulsantes ni exceso de emojis genéricos que parezcan generados por IA.
   - Usá siempre paletas sobrias, editoriales y mates (tonos hueso/arena `#f4f1ea`, carbón/negro mate `#111111`, grises neutros), sombras naturales sutiles y transiciones orgánicas, lentas y fluidas (`cubic-bezier(0.22, 1, 0.36, 1)`).
