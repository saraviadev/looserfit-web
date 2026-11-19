# HANDOFF_LOOSERFIT.md — Documento de Traspaso Técnico y Estado del Proyecto

> [!WARNING]
> **AVISO IMPORTANTE SOBRE EL COMMIT `2c0a070`:**  
> El commit `2c0a070` (Paso B: mails con Resend y newsletter con `bcc`) se implementó antes de que el dueño revisara el diseño. **NO se hace push hasta que el dueño revise su diff** (dependencias nuevas agregadas, comportamiento sin `RESEND_API_KEY`, uso de `to`/`bcc`, remitente).

Documento generado para pausar y retomar la auditoría y estabilización técnica del e-commerce Looserfit (`tienda-backend` + `tienda-frontend`).

---

### 1. REGLAS DE TRABAJO Y LÍMITES OPERATIVOS
- [DECIDIDO] **SIN PUSH**: Prohibido hacer `git push` a `origin` o cualquier remoto sin orden explícita del usuario.
- [DECIDIDO] **SIN CONEXIÓN A MONGO ATLAS EN PRUEBAS**: Prohibido conectarse a MongoDB Atlas durante tests o scripts locales. Los tests corren exclusivamente con `mongodb-memory-server` y la guarda estricta anti-Atlas implementada en `tests/setup.js`.
- [DECIDIDO] **PRIMERO SOLO LECTURA Y APROBACIÓN**: Antes de implementar cualquier cambio o refactor, se debe presentar el diseño técnico, archivos afectados y esperar la aprobación explícita del usuario.
- [DECIDIDO] **COMMITS ATÓMICOS**: Un commit chico y aislado por cada fix/feature con mensaje descriptivo.
- [DECIDIDO] **CRITERIO DE FINALIZACIÓN**: No declarar nada como "listo" sin mostrar el diff completo (`git diff` o `git show`), la ejecución completa de tests (`npm test`) y `git log -1`.
- [DECIDIDO] **VALIDACIÓN DE COMPROBANTES**: No modificar la validación de archivos del comprobante tal como está hoy (en frontend `PedidoExito.jsx:152` tiene `accept="image/*"` y en backend `storage.js:11-14` multer memoryStorage con límite de 10MB sin fileFilter).
- [VERIFICADO] **COSTOS DE ENVÍO VIGENTES**:
  - Retiro en sucursal: **$7.500**
  - Envío a domicilio: **$11.000**

---

### 2. ESTADO DEL REPOSITORIO Y RAMAS
- [VERIFICADO] **Ramas locales y remotas**:
  1. `main` (local): Contiene los commits locales previos `1572e6b` (soft delete y admin panel) y `82938ff`. **No se tocó en ningún momento**.
  2. `backup/main-local`: Creada como resguardo de seguridad idéntica al `main` local antes de cualquier cambio (`git rev-parse backup/main-local` == `82938ff8a46434d7f64962bf2a4eb07d97844824`).
  3. `origin/main`: Hash `e1a5321` (último commit oficial en producción en GitHub).
  4. `fix/auditoria-tecnica`: Rama activa de trabajo, recreada limpia desde `origin/main` (`e1a5321`).

- [VERIFICADO] **Lista de commits en `fix/auditoria-tecnica`**:
  - `2c0a070` [SOLO LOCAL / NO PUSHEADO]: `feat: implementar envio de emails transaccionales con Resend API HTTP y fallback SMTP` (Paso B, pendiente de revisión del dueño).
  - `cfbaf7f` [SOLO LOCAL / NO PUSHEADO]: `fix: restaurar acceso a pedidos sin usuario asignado y mantener PORT en 3000` (Ajuste H11 y PORT).
  - `f141396` [SOLO LOCAL / NO PUSHEADO]: `fix: usar BASE_URL para consulta de HomeContent en BrandRoutes y agregar brand slug a producto (H1)` (H1 ampliado).
  - `18e36ae` [SOLO LOCAL / NO PUSHEADO]: `fix: asegurar URL de produccion en enlace de seguimiento de email (H12)`.
  - `a2268af` [SOLO LOCAL / NO PUSHEADO]: `fix: corregir autorizacion de pedidos en getOrderById y asociacion de usuario (H11)`.
  - `41b36dd` [SOLO LOCAL / NO PUSHEADO]: `test: configurar runner de tests en memoria con guarda anti-atlas y tests de caracterizacion` (Fase 1 / H10).
  - `e1a5321` [EN PRODUCCIÓN / PUSHEADO]: `security: eliminar fallback de credenciales SMTP y prevenir mass assignment en updateProfile` (H2 y H3).

- [VERIFICADO] **Resultados de Verificación Automatizada**:
  - Backend: `npm test` en `tienda-backend` → **4 Test Suites passed, 25 Tests passed, 0 failed**.
  - Frontend: `npm run build` en `tienda-frontend` → **Build exitoso en ~220ms, 0 errores**.
  - Árbol de trabajo: `git status` → **nothing to commit, working tree clean** (con `HANDOFF_LOOSERFIT.md` excluido en `.git/info/exclude`).

- [VERIFICADO] **Comandos para verificar estado al retomar**:
  ```bash
  git status
  git branch -a
  git log --oneline -8
  npm test --prefix tienda-backend
  npm run build --prefix tienda-frontend
  ```

---

### 3. TABLA DE HALLAZGOS (H1 A H12)

| ID | Hallazgo | Estado | Detalle / Commit |
| :--- | :--- | :--- | :--- |
| **H1** | Fetch relativo de la Home en App.jsx y pedidos de producto sin ?brand= | [ARREGLADO LOCAL] | Arreglado en commit `f141396`. |
| **H2** | Mass assignment en updateProfile | [EN PRODUCCIÓN] | Arreglado en commit `e1a5321`. Test de regresión en `characterization.test.js`. |
| **H3** | Fallback de contraseña SMTP en email.js | [EN PRODUCCIÓN] | Arreglado en `e1a5321`; la contraseña sigue en el historial de git y hay que revocarla obligatoriamente. Test en `characterization.test.js`. |
| **H4** | El borrado de imágenes llama a deleteFromCloudinary pero se sube a ImageKit (resolver fileId por URL sin cambiar esquema) | [PENDIENTE] | Fase 4 del plan. |
| **H5** | Costos de envío fijos y duplicados en backend y frontend (los valores actuales $7.500/$11.000 ya están aplicados; falta fuente única) | [PENDIENTE] | Fase 3 del plan. |
| **H6** | Newsletter y aviso de lanzamiento exponen emails en `to` | [ARREGLADO LOCAL / PENDIENTE REVISIÓN] | Arreglado en commit `2c0a070`. Pendiente de revisión del dueño antes de push. |
| **H7** | Stock global sin stock por talle | [PENDIENTE] | Fase 5 del plan (requiere diseño y aprobación aparte). |
| **H8** | Condición de carrera en orderNumber (el índice único ya existe; falta reintentar ante E11000) | [PENDIENTE] | Fase 3 del plan. |
| **H9** | Webhook de Mercado Pago sin idempotencia, con respuesta 200 tardía y descuento de stock no atómico | [PENDIENTE] | Fase 3 del plan. |
| **H10** | Sin runner de tests | [RESUELTO] | Resuelto en commit `41b36dd` con Jest + Supertest + MongoMemoryServer + guarda anti-Atlas. |
| **H11** | Comprobante y pedidos con 403 por tokenUser._id vs id | [ARREGLADO LOCAL] | Arreglado en `a2268af` y ajustado en `cfbaf7f` para no bloquear pedidos sin usuario. |
| **H12** | Link de seguimiento a localhost en mails | [ARREGLADO LOCAL] | Arreglado en commit `18e36ae`. Resuelve en cascada `SITE_FRONTEND_URL` / `FRONTEND_URL` / `https://www.looserfit.com`. |

- **Mapeo de Fases Pendientes**:
  - **Fase 3**: H8, H5, H9
  - **Fase 4**: H4
  - **Fase 5**: H7 (stock por talle, solo tras aprobación de diseño)

---

### 4. DECISIONES TOMADAS
- [DECIDIDO] **H11 sin auto-reclamo de pedidos por email**: No escribir en la base de datos durante una lectura `GET`. Los pedidos con `usuario: null` quedan accesibles con su ID como antes (200), evitando bloquear compras históricas o de invitados. Solo se bloquea con 403 cuando el pedido *tiene* un usuario asignado y quien consulta no es dueño ni admin.
- [DECIDIDO] **PORT en `index.js`**: Mantener `const PORT = 3000;` fijo sin `process.env.PORT` para asegurar cero diferencias de comportamiento en producción.
- [DECIDIDO] **Emails transaccionales (Paso B)**: Migrar a la API HTTP de Resend (`https://api.resend.com/emails`) por puerto 443 para evitar bloqueos de sockets SMTP en Render Free. Mantener Gmail SMTP únicamente como fallback para desarrollo local offline.
- [DECIDIDO] **Stock por talle (H7 - Fase 5)**: Requiere presentación de diseño previo y aprobación explícita del dueño antes de escribir código.
- [DECIDIDO] **Modelo `Order.js` y Método de Pago**: Se verificó que `Order.js` **no guarda método de pago ni ID de pago** (solo tiene `estado: 'Pendiente'/'Pagado'`). Esto impide distinguir quién pagó por Mercado Pago de quién eligió transferencia bancaria. **Hay que decidir cómo resolverlo antes de ajustar la alerta amarilla y la reconciliación del webhook**.

---

### 5. INSTRUCCIONES PENDIENTES Y ESTADO DE EJECUCIÓN
- [VERIFICADO] **(a) PORT y `package-lock.json`**: PORT revertido a 3000 en commit `cfbaf7f`. Se auditó `package-lock.json` confirmando paridad 100% en las 11 dependencias de producción respecto a `e1a5321`.
- [VERIFICADO] **(b) Ajuste H11 y Test 2b**: Implementado en commit `cfbaf7f`. Test 2b actualizado validando status 200 en pedidos sin usuario.
- [VERIFICADO] **(c) `getProductoById` y avisos `BRAND_MISSING`**: En commit `f141396` se actualizaron todos los llamadores (`Producto.jsx`, `Carrito.jsx`, `AdminNuevoProducto.jsx`, `CartContext.jsx`). `api.js` resuelve automáticamente el slug de la marca activa (`/sport/*` → `sport`, de lo contrario `fit`).
- [VERIFICADO] **(d) Alerta amarilla (Lectura del modelo `Order`)**: Se verificó el modelo `Order.js`. **No guarda método de pago ni ID de pago**. Solo tiene `estado` (Pendiente/Pagado). La franja aparece porque `Checkout.jsx` guarda `looserfit_guest_token` en `localStorage` y la alerta chequea si `estado === 'Pendiente' && !comprobante`. [PENDIENTE] Definir con el dueño cómo distinguir el método de pago en `Order` antes de ajustar la alerta y el webhook.
- [VERIFICADO / PENDIENTE REVISIÓN] **(e) Paso B de mails**: Implementado en commit `2c0a070`. Incluye `sendEmail`, templates, tests de caracterización de HTML, y script `scripts/send-test-emails.js` (protegido por `TEST_EMAIL_TO`). [PENDIENTE] Revisión del diff por parte del dueño antes de autorizar push; cargar variables en Render y probar en vivo cuando el dueño configure Resend.
- [PENDIENTE] **(f) Fases 3, 4 y 5 del plan original**:
  - Fase 3 (H8, H5, H9): Concurrencia en `orderNumber`, fuente única de costos de envío, e idempotencia/atomicidad en webhook de MP.
  - Fase 4 (H4): Resolver `fileId` a partir de la URL sin cambiar el esquema (`imagenes` sigue siendo `[String]`) y corregir borrado físico de imágenes.
  - Fase 5 (H7): Rediseño de stock por talle (diseño previo obligatorio).

---

### 6. HALLAZGOS DE PRODUCCIÓN
- [VERIFICADO] **Log de Email en Render**: El log de arranque en producción muestra:
  `⚠️ Email no disponible: Connection timeout`
- [NO VERIFICADO] **Causa del timeout de email**: Bloqueo de puertos SMTP salientes (587/465) en Render Free, porque el tipo de instancia no se confirmó en el panel.
- [VERIFICADO] **Avisos `BRAND_MISSING`**: Se generaban en producción al navegar productos porque `getProductoById` no enviaba `?brand=`. Solucionado en `f141396`.
- [NO VERIFICADO] **Instancia de Render**: No se pudo verificar directamente en el dashboard de Render si es Free o Starter.
- [NO VERIFICADO] **Cantidad de pedidos viejos con usuario vacío**: Por regla estricta anti-Atlas, no se consultó la base de producción en Atlas para contar cuántos pedidos históricos tienen `usuario: null`.

---

### 7. ACCIONES QUE DEBE REALIZAR EL DUEÑO (FUERA DEL CÓDIGO)
1. **Revocación OBLIGATORIA de credenciales SMTP**: Revocar inmediatamente en la cuenta de Google la contraseña de aplicación de Gmail que quedó expuesta en el historial anterior de git. Generar una nueva si se desea mantener el fallback local.
2. **Variables en Render Dashboard**:
   - `FRONTEND_URL` = `https://www.looserfit.com`
   - `SITE_FRONTEND_URL` = `https://www.looserfit.com`
3. **Paso B (Resend)**:
   - Crear cuenta en [Resend.com](https://resend.com).
   - Verificar el dominio `looserfit.com` (o usar remitente de pruebas).
   - Cargar en Render:
     - `RESEND_API_KEY` = `re_...`
     - `EMAIL_FROM` = `Looserfit <pedidos@looserfit.com>`
4. **Prueba en Vivo**:
   - Una vez cargadas las keys en Render y hecho el push (cuando se ordene), ejecutar una compra de prueba con cuenta de cliente para validar:
     - Recepción del email vía Resend.
     - Subida de comprobante en `/pedido-exito`.
     - Desaparición de la franja amarilla.

---

### 8. CÓMO RETOMAR EN UNA NUEVA SESIÓN (GUÍA PASO A PASO)
1. **Verificar el punto de partida**:
   ```bash
   git status
   git branch
   git log --oneline -8
   ```
   Confirmar que estás en la rama `fix/auditoria-tecnica` y que el HEAD es `2c0a070`.
2. **Ejecutar tests para validar estado limpio**:
   ```bash
   npm test --prefix tienda-backend
   npm run build --prefix tienda-frontend
   ```
   Deben pasar los 25 tests en backend y compilar el frontend sin errores.
3. **LO QUE NUNCA DEBES HACER**:
   - NUNCA hagas `git push` sin orden explícita del usuario.
   - NUNCA conectes a MongoDB Atlas (`mongodb.net`) ni quites la guarda anti-Atlas.
   - NUNCA modifiques ni rebases la rama `main` ni `backup/main-local`.
   - NUNCA agregues dependencias de producción innecesarias.
4. **Próximos pasos a seguir en orden**:
   - Revisión del diff de `2c0a070` con el dueño.
   - Decidir con el dueño cómo registrar el método de pago en `Order.js` (Punto 4 y 5.d) para resolver la alerta amarilla y webhook.
   - Si el dueño aprueba el push de los commits de Fase 2 y Paso B (`a2268af`, `18e36ae`, `f141396`, `cfbaf7f`, `2c0a070`): proceder con el push coordinado.
   - Continuar con la Fase 3 (H8, H5, H9).

---

### 9. ESPECIFICACIONES ACORDADAS PARA LO PENDIENTE
- **H8 (orderNumber)**: el índice único ya existe. Reintentar ante E11000 hasta 5 veces, recalculando el número. No cambiar el formato visible. Test de creaciones concurrentes.
- **H5 (envío)**: fuente única en el backend (por defecto sucursal $7.500 y domicilio $11.000, sobrescribible por variable de entorno). Debe alimentar orderService.js, paymentRoutes.js, test-order.js y un endpoint de configuración. El backend siempre recalcula y nunca confía en el costo que manda el cliente. En Checkout.jsx los valores de respaldo son solo para mostrar mientras carga o si falla el endpoint (el checkout nunca queda sin costo de envío). El texto de la línea 154 usa los mismos valores. Los totales de hoy no cambian.
- **H9 (webhook de MP)**: actualización atómica con findOneAndUpdate (solo si el estado no es 'Pagado'); solo quien gana la actualización descuenta stock y manda mails. Responder 200 de inmediato y procesar en segundo plano. Consultar el pago a la API de MP y validar que external_reference y monto coincidan con la orden. Descuento de stock atómico y condicionado. Script o endpoint admin de reconciliación de pedidos "Pendiente" contra MP (solo lectura por defecto, con flag para aplicar) y un /health liviano.
- **H4 (ImageKit)**: resolver el fileId a partir de la URL, SIN cambiar el esquema (imagenes sigue siendo [String]). Antes de borrar, verificar que ninguna otra colección o documento use la misma URL (guiaTalles compartida, banners de homeService). Un fallo de borrado nunca rompe la edición de productos ni el flujo de pedidos (try/catch y log). Sin borrado masivo de huérfanas: solo listado en dry-run. Corregí la línea que dice "guardar fileId": no es lo acordado.
- **H7 (stock por talle)**: diseño retrocompatible con stockPorTalle conviviendo con `stock` y `talles`, stock global derivado como suma, migración con dry-run y reversible, descuento atómico por talle y feature flag o fallback para productos sin migrar. Requiere diseño y aprobación aparte antes de escribir código.
- **Alerta amarilla**: solo para pedidos Pendientes que necesiten comprobante (no los pagados por Mercado Pago); limpiar looserfit_guest_token cuando MP vuelve con approved; agregar botón de cierre. Requiere primero decidir cómo guardar el método de pago en Order.js (campo nuevo aditivo).
- **Publicación (solo con orden explícita del dueño)**: revisar el diff de 2c0a070, cargar las variables en Render, push de la rama y merge a origin/main, prueba real con un pedido por transferencia y el email del dueño, y recién después rebasar `main` local sobre el nuevo origin/main para sumar el soft delete y el panel admin. Esta es la única excepción a la regla de no rebasar `main`.
- **Pedidos viejos con usuario vacío**: el dueño los revisa a mano en Atlas (solo lectura). No se automatiza ningún reclamo.
- **Cada fix va con sus tests, un commit atómico y muestra de diff antes de declararlo listo.**
