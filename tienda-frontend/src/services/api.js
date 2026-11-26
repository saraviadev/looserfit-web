// ============================================
// API.JS — Todas las llamadas al backend
// ============================================

const hostname = window.location.hostname
const isLocal = hostname === 'localhost' || 
                hostname === '127.0.0.1' || 
                hostname.startsWith('192.168.') || 
                hostname.startsWith('10.') || 
                hostname.startsWith('172.') ||
                hostname.startsWith('100.')

const envApiUrl = import.meta.env.VITE_API_URL?.replace(/\/$/, '')
const isEnvLocalhost = envApiUrl && (envApiUrl.includes('localhost') || envApiUrl.includes('127.0.0.1'))

export const BASE_URL = (isLocal && (!envApiUrl || isEnvLocalhost))
  ? `http://${hostname}:3000/api`
  : (envApiUrl || 'https://looserfit-api.onrender.com/api')

// Helper para obtener el token guardado
export const getAuthHeaders = () => {
  const token = localStorage.getItem('looserfit_token')
  if (!token || token === 'null' || token === 'undefined') return {}
  return { 'Authorization': `Bearer ${token}` }
}

// Multi-marca: helper para obtener el slug de la marca activa desde la URL
// /sport/* → 'sport'  |  /* → 'fit'
export const getBrandSlug = () => {
  const path = window.location.pathname
  return path.startsWith('/sport') ? 'sport' : 'fit'
}

// Multi-marca: resolver una marca por slug
export async function resolveBrand(slug) {
  const res = await fetch(`${BASE_URL}/brands/resolve?slug=${slug}`)
  if (!res.ok) throw new Error(`Marca '${slug}' no encontrada`)
  return res.json()
}

// --- Traer todos los productos ---
export async function getProductos(filtros = {}, brandSlug) {
  const params = new URLSearchParams()

  // Multi-marca: siempre enviar el brand
  params.append('brand', brandSlug || getBrandSlug())

  if (filtros.categoria)      params.append('categoria', filtros.categoria)
  if (filtros.corte)          params.append('corte', filtros.corte)
  if (filtros.q)              params.append('q', filtros.q)
  if (filtros.soloPublicados) params.append('soloPublicados', 'true')
  if (filtros.esNuevoDrop)    params.append('esNuevoDrop', 'true')

  const query = params.toString()
  const url   = query
    ? `${BASE_URL}/products/search?${query}`
    : `${BASE_URL}/products/all`

  const res = await fetch(url)
  if (!res.ok) throw new Error('Error al obtener productos')
  return res.json()
}

// --- Traer un producto por ID ---
export async function getProductoById(id, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/products/${id}?brand=${slug}`)
  if (!res.ok) throw new Error('Producto no encontrado')
  return res.json()
}



export async function getPedidos(deleted = false) {
  const query = deleted ? '?deleted=true' : ''
  const res = await fetch(`${BASE_URL}/orders/all${query}`, {
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('looserfit_token')
      localStorage.removeItem('looserfit_user')
      window.location.reload() // Recargar para que AuthContext detecte el cierre de sesión
    }
    throw new Error('Error al obtener pedidos')
  }
  return res.json()
}

// --- Crear preferencia de pago (Mercado Pago) ---
export async function crearPreferenciaPago(orderId, guestToken) {
  const headers = {
    'Content-Type': 'application/json',
    ...getAuthHeaders()
  }
  if (guestToken) {
    headers['x-guest-token'] = guestToken
  }

  const res = await fetch(`${BASE_URL}/payments/create-preference`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ orderId, guestToken })
  })
  if (!res.ok) {
    let mensaje = 'Error al generar el link de pago'
    try {
      const data = await res.json()
      mensaje = data.mensaje || data.error || mensaje
    } catch {
      // dejamos mensaje genérico
    }
    throw new Error(mensaje)
  }
  return res.json()
}

export async function getPedidoById(id, guestToken) {
  const headers = {
    ...getAuthHeaders()
  }
  const effectiveGuestToken = guestToken || localStorage.getItem('looserfit_guest_token')
  if (effectiveGuestToken) {
    headers['x-guest-token'] = effectiveGuestToken
  }
  const res = await fetch(`${BASE_URL}/orders/${id}`, {
    headers
  })
  if (!res.ok) throw new Error('Pedido no encontrado')
  return res.json()
}

export async function confirmarPagoMercadoPago(orderId, paymentId) {
  const res = await fetch(`${BASE_URL}/payments/confirm-payment`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ orderId, paymentId })
  })
  if (!res.ok) return null
  return res.json().catch(() => null)
}

export async function actualizarEstadoPedido(id, estado) {
  const res = await fetch(`${BASE_URL}/orders/${id}/estado`, {
    method: 'PATCH',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ estado }),
  })
  if (!res.ok) throw new Error('No se pudo actualizar estado')
  return res.json()
}

export async function subirComprobante(orderId, formData, guestToken) {
  const headers = {}
  const token = localStorage.getItem('looserfit_token')
  if (token && token !== 'null' && token !== 'undefined') {
    headers['Authorization'] = `Bearer ${token}`
  }
  const effectiveGuestToken = guestToken || localStorage.getItem('looserfit_guest_token')
  if (effectiveGuestToken) {
    headers['x-guest-token'] = effectiveGuestToken
  }

  const res = await fetch(`${BASE_URL}/orders/upload-comprobante/${orderId}`, {
    method: 'POST',
    headers,
    body: formData,
  })

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(data?.mensaje || data?.error || 'No se pudo subir el comprobante')
  }
  return data
}

export async function getMisPedidos() {
  const res = await fetch(`${BASE_URL}/orders/mine`, {
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) {
    if (res.status === 401) {
      localStorage.removeItem('looserfit_token')
      localStorage.removeItem('looserfit_user')
      window.location.reload()
    }
    throw new Error('Error al obtener tus pedidos')
  }
  return res.json()
}

export async function actualizarTrackingPedido(id, trackingNumber) {
  const res = await fetch(`${BASE_URL}/orders/${id}/tracking`, {
    method: 'PATCH',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ trackingNumber }),
  })
  if (!res.ok) throw new Error('No se pudo actualizar seguimiento')
  return res.json()
}

export async function eliminarProducto(id, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/products/${id}?brand=${slug}`, { 
    method: 'DELETE',
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('No se pudo eliminar')
  return res.json()
}

export async function togglePublicadoProducto(id, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/products/${id}/toggle?brand=${slug}`, { 
    method: 'PATCH',
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('No se pudo actualizar visibilidad')
  return res.json()
}

export async function toggleDropProducto(id, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/products/${id}/toggle-drop?brand=${slug}`, { 
    method: 'PATCH',
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('No se pudo actualizar estado drop')
  return res.json()
}

export async function bulkToggleDropProductos(productIds, estado, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/products/bulk/toggle-drop?brand=${slug}`, {
    method: 'PATCH',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders() 
    },
    body: JSON.stringify({ productIds, estado })
  })
  if (!res.ok) throw new Error('No se pudo actualizar el estado drop masivamente')
  return res.json()
}

export async function eliminarPedido(id) {
  const res = await fetch(`${BASE_URL}/orders/${id}`, {
    method: 'DELETE',
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('No se pudo mover el pedido a la papelera')
  return res.json()
}

export async function eliminarPedidosBulk(ids) {
  const res = await fetch(`${BASE_URL}/orders/delete-bulk`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ ids })
  })
  if (!res.ok) throw new Error('No se pudieron mover los pedidos a la papelera')
  return res.json()
}

export async function getHomeContent(brandSlug) {
  // Multi-marca: pasar el brand slug para cargar el home de la marca correcta
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/home?brand=${slug}&_t=${Date.now()}`)
  if (!res.ok) throw new Error('No se pudo cargar contenido home')
  return res.json()
}

export async function getOrderByToken(token) {
  const res = await fetch(`${BASE_URL}/orders/track/${token}`)
  if (!res.ok) throw new Error('Seguimiento no encontrado')
  return res.json()
}

export async function updateHeroImages(formData, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/home/hero?brand=${slug}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders() },
    body: formData,
  })
  if (!res.ok) {
    let mensaje = `Error ${res.status}: No se pudo actualizar el hero`
    try {
      const data = await res.json()
      mensaje = data.mensaje || data.error || mensaje
    } catch { 
      if (res.status === 413) mensaje = "La imagen es demasiado grande para el servidor (Error 413)."
    }
    throw new Error(mensaje)
  }
  return res.json()
}

export async function updateFamilyImages(formData, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/home/family?brand=${slug}`, {
    method: 'PUT',
    headers: { ...getAuthHeaders() },
    body: formData,
  })
  if (!res.ok) {
    let mensaje = 'No se pudo actualizar las fotos family'
    try {
      const data = await res.json()
      mensaje = data.mensaje || data.error || mensaje
    } catch { /* ignorar */ }
    throw new Error(mensaje)
  }
  return res.json()
}

export async function updateHomeSettings(settings, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/home/settings?brand=${slug}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(settings)
  })
  if (!res.ok) {
    let mensaje = 'Error al guardar la configuración de lanzamiento'
    try {
      const data = await res.json()
      mensaje = data.mensaje || data.error || mensaje
    } catch {
      // mantengo el mensaje por defecto
    }
    throw new Error(mensaje)
  }
  return res.json()
}

export async function updateFeaturedProducts(productIds, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/home/featured?brand=${slug}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ productIds })
  })
  if (!res.ok) {
    let mensaje = 'No se pudo actualizar los productos destacados'
    try {
      const data = await res.json()
      mensaje = data.mensaje || data.error || mensaje
    } catch { /* ignorar */ }
    throw new Error(mensaje)
  }
  return res.json()
}

// --- AUTH ---
export async function login(email, password) {
  const res = await fetch(`${BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password })
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.error || 'Error al iniciar sesión')
  }
  return res.json()
}

export async function register(userData) {
  const res = await fetch(`${BASE_URL}/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(userData)
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.error || 'Error al registrarse')
  }
  return res.json()
}

export async function registerFromOrder(data) {
  const res = await fetch(`${BASE_URL}/auth/register-from-order`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  if (!res.ok) {
    const d = await res.json()
    throw new Error(d.error || 'No se pudo crear la cuenta')
  }
  return res.json()
}

export async function forgotPassword(email) {
  const res = await fetch(`${BASE_URL}/auth/forgot-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'No se pudo enviar el código')
  return data
}

export async function resetPassword(email, code, newPassword) {
  const res = await fetch(`${BASE_URL}/auth/reset-password`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, code, newPassword })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.error || 'No se pudo cambiar la contraseña')
  return data
}

// --- ADMIN NEWSLETTER ---
export async function sendNewsletter(asunto, contenido) {
  const res = await fetch(`${BASE_URL}/admin/newsletter`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ asunto, contenido })
  })
  if (!res.ok) {
    const data = await res.json()
    throw new Error(data.error || 'Error al enviar noticia')
  }
  return res.json()
}

// --- CATEGORIAS ---
export async function getCategories(brandSlug) {
  // Multi-marca: filtrar categorías por marca
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/categories?brand=${slug}`)
  if (!res.ok) throw new Error('Error al obtener categorías')
  return res.json()
}

// --- PEDIDOS de orden: siempre incluir brand en la creación ---
export async function crearPedidoConBrand(pedidoData, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/orders/create?brand=${slug}`, {
    method:  'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify(pedidoData)
  })
  if (!res.ok) {
    let mensaje = 'Error al crear el pedido'
    try {
      const data = await res.json()
      mensaje = data.mensaje || data.error || mensaje
    } catch {
      // dejamos mensaje por defecto
    }
    throw new Error(mensaje)
  }
  return res.json()
}
export async function restaurarPedido(id) {
  const res = await fetch(`${BASE_URL}/orders/${id}/restore`, {
    method: 'PATCH',
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('No se pudo restaurar el pedido')
  return res.json()
}

export async function restaurarPedidosBulk(ids) {
  const res = await fetch(`${BASE_URL}/orders/restore-bulk`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ ids })
  })
  if (!res.ok) throw new Error('No se pudieron restaurar los pedidos')
  return res.json()
}

// --- ARREPENTIMIENTO Y DEFENSA DEL CONSUMIDOR (F5) ---
export async function crearSolicitudArrepentimiento(datos, brandSlug) {
  const slug = brandSlug || getBrandSlug()
  const res = await fetch(`${BASE_URL}/arrepentimientos?brand=${slug}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(datos)
  })
  if (!res.ok) {
    let mensaje = 'Error al registrar solicitud de arrepentimiento'
    try {
      const d = await res.json()
      mensaje = d.mensaje || d.error || mensaje
    } catch { /* ignore */ }
    throw new Error(mensaje)
  }
  return res.json()
}

export async function getSolicitudesArrepentimiento(filtros = {}) {
  const params = new URLSearchParams()
  if (filtros.brand) params.append('brand', filtros.brand)
  if (filtros.status) params.append('status', filtros.status)
  const q = params.toString() ? `?${params.toString()}` : ''
  const res = await fetch(`${BASE_URL}/arrepentimientos/all${q}`, {
    headers: { ...getAuthHeaders() }
  })
  if (!res.ok) throw new Error('Error al obtener solicitudes de arrepentimiento')
  return res.json()
}

export async function actualizarEstadoArrepentimiento(id, status, resolutionNotes) {
  const res = await fetch(`${BASE_URL}/arrepentimientos/${id}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...getAuthHeaders()
    },
    body: JSON.stringify({ status, resolutionNotes })
  })
  if (!res.ok) throw new Error('Error al actualizar estado de la solicitud')
  return res.json()
}

// --- ANALÍTICA DE TRÁFICO Y ATRIBUCIÓN DE ANUNCIOS (META ADS) ---
export async function registrarEventoTrafico(payload) {
  const sendTrack = async () => {
    const res = await fetch(`${BASE_URL}/admin/traffic/track`, {
      method: 'POST',
      keepalive: true,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...payload,
        brand: payload?.brand || getBrandSlug()
      })
    })
    if (!res.ok) throw new Error('Track failed')
    return res.json().catch(() => ({ ok: true }))
  }

  try {
    return await sendTrack()
  } catch {
    // Reintento automático a los 3s por si el servidor estaba despertando (cold start)
    return new Promise((resolve) => {
      setTimeout(() => {
        sendTrack().then(resolve).catch(() => resolve(null))
      }, 3000)
    })
  }
}

export async function getTrafficStats(brandSlug) {
  const headers = { ...getAuthHeaders() }
  if (isLocal) {
    headers['x-dev-preview'] = 'true'
  }
  const q = brandSlug ? `?brand=${encodeURIComponent(brandSlug)}` : ''
  const res = await fetch(`${BASE_URL}/admin/traffic/stats${q}`, { headers })
  if (!res.ok) throw new Error('Error al obtener estadísticas de tráfico')
  return res.json()
}

export async function clearTrafficStats(brandSlug) {
  const headers = { ...getAuthHeaders() }
  if (isLocal) {
    headers['x-dev-preview'] = 'true'
  }
  const q = brandSlug ? `?brand=${encodeURIComponent(brandSlug)}` : ''
  const res = await fetch(`${BASE_URL}/admin/traffic/clear${q}`, {
    method: 'DELETE',
    headers
  })
  if (!res.ok) throw new Error('Error al reiniciar contador')
  return res.json()
}
