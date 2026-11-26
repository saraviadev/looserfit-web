/**
 * pixel.js — Integración de Meta Pixel (Facebook & Instagram Ads) para LooserFit
 * Soporta el funnel completo: PageView, ViewContent, AddToCart, InitiateCheckout, Purchase
 */

export const META_PIXEL_ID = import.meta.env.VITE_META_PIXEL_ID || '2223039155311034'
export const SECONDARY_META_PIXEL_ID = '28830818503220568'
export const COOKIE_CONSENT_KEY = 'cookie_consent'

export function getCookieConsent() {
  if (typeof window === 'undefined') return null
  try {
    return localStorage.getItem(COOKIE_CONSENT_KEY)
  } catch {
    return null
  }
}

export function setCookieConsent(value) {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(COOKIE_CONSENT_KEY, value)
  } catch {
    // ignorar si localStorage está restringido
  }
}

export function hasCookieConsent() {
  return getCookieConsent() === 'accepted'
}

// Inicializar el script oficial de Meta Pixel dinámicamente solo si existe consentimiento
export function initMetaPixel() {
  if (typeof window === 'undefined') return
  if (!META_PIXEL_ID || !hasCookieConsent()) return

  // Evitar doble inicialización
  if (window.fbq) return

    !(function (f, b, e, v, n, t, s) {
    if (f.fbq) return
    n = f.fbq = function () {
      n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments)
    }
    if (!f._fbq) f._fbq = n
    n.push = n
    n.loaded = !0
    n.version = '2.0'
    n.queue = []
    t = b.createElement(e)
    t.async = !0
    t.src = v
    s = b.getElementsByTagName(e)[0]
    s.parentNode.insertBefore(t, s)
  })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js')
  
  if (SECONDARY_META_PIXEL_ID && SECONDARY_META_PIXEL_ID !== META_PIXEL_ID) {
    window.fbq('init', SECONDARY_META_PIXEL_ID)
  }
  window.fbq('init', META_PIXEL_ID)
}

// Ejecutor seguro (a prueba de adblockers, entornos sin pixel o falta de consentimiento)
export function trackPixelEvent(eventName, params = {}) {
  if (typeof window === 'undefined') return
  if (!hasCookieConsent()) return
  if (!window.fbq && META_PIXEL_ID) {
    initMetaPixel()
  }
  if (typeof window.fbq === 'function') {
    try {
      window.fbq('track', eventName, params)
    } catch {
      // Ignorar silenciosamente si hay extensiones bloqueadoras
    }
  }
}

export function trackPageView() {
  trackPixelEvent('PageView')
}

export function trackViewContent(producto) {
  if (!producto) return
  const categoryName =
    typeof producto.categoria === 'object'
      ? producto.categoria?.name
      : producto.categoria
  trackPixelEvent('ViewContent', {
    content_name: producto.nombre,
    content_category: categoryName || 'Streetwear',
    content_ids: [String(producto._id)],
    content_type: 'product',
    value: Number(producto.precioOferta || producto.precio || 0),
    currency: 'ARS'
  })
}

export function trackAddToCart(item) {
  if (!item) return
  trackPixelEvent('AddToCart', {
    content_name: item.nombre,
    content_ids: [String(item._id || item.productoId)],
    content_type: 'product',
    value: Number(item.precioOferta || item.precio || 0),
    currency: 'ARS'
  })
}

export function trackInitiateCheckout(total, numItems) {
  trackPixelEvent('InitiateCheckout', {
    value: Number(total || 0),
    currency: 'ARS',
    num_items: Number(numItems || 1)
  })
}

export function trackPurchase(pedido) {
  if (!pedido || pedido._id === 'sample_dev_id') return
  const orderKey = String(pedido._id || pedido.orderNumber || '')
  if (orderKey) {
    try {
      const storageKey = `looserfit_pixel_purchased_${orderKey}`
      if (localStorage.getItem(storageKey)) return
      localStorage.setItem(storageKey, 'true')
    } catch {
      // Ignorar si localStorage está bloqueado
    }
  }

  const contentIds = Array.isArray(pedido.productos)
    ? pedido.productos.map(p => String(p.productoId || p._id || '')).filter(Boolean)
    : []
  const numItems = Array.isArray(pedido.productos)
    ? pedido.productos.reduce((acc, p) => acc + Number(p.cantidad || 1), 0)
    : 1

  trackPixelEvent('Purchase', {
    value: Number(pedido.total || 0),
    currency: 'ARS',
    content_type: 'product',
    content_ids: contentIds,
    num_items: numItems,
    order_id: String(pedido.orderNumber || pedido._id || '')
  })
}

// Fallback en memoria por si el navegador in-app de Instagram/Safari bloquea sessionStorage
const trackedSignaturesMemory = new Set()

/**
 * Detecta si la visita actual provino de un anuncio de Meta Ads (?fbclid=..., utm_source=meta_ads, etc.),
 * de Instagram orgánico (bio/historias) o entrada directa, y lo registra en el backend para el panel Admin.
 */
export function detectAndTrackVisitSource(registrarEventoTraficoFn) {
  if (typeof window === 'undefined') return

  try {
    const params = new URLSearchParams(window.location.search)
    // No contabilizar visitas técnicas al propio panel admin
    if (window.location.pathname.startsWith('/admin')) return

    const fbclid = params.get('fbclid')
    const utmSource = (params.get('utm_source') || '').toLowerCase().trim()
    const utmMedium = (params.get('utm_medium') || '').toLowerCase().trim()
    const utmCampaign = (params.get('utm_campaign') || '').trim()
    const adId = params.get('ad_id') || params.get('campaign_id') || params.get('adset_id')
    const igsh = params.get('igsh') || params.get('igshid')
    const referrer = (document.referrer || '').toLowerCase()

    const hasAdParams = Boolean(
      fbclid ||
      adId ||
      utmCampaign ||
      utmSource.includes('meta') ||
      utmSource.includes('anuncio') ||
      utmSource.includes('fb') ||
      utmSource.includes('facebook') ||
      utmSource.includes('ig_ads') ||
      ['paid', 'cpc', 'ppc', 'ad', 'ads', 'anuncio', 'meta_ads', 'paid_social'].includes(utmMedium)
    )

    const hasIgOrganic = Boolean(
      !hasAdParams && (
        igsh ||
        utmSource === 'ig' ||
        utmSource === 'instagram' ||
        utmSource === 'bio' ||
        referrer.includes('instagram.com')
      )
    )

    let source = 'direct'
    if (hasAdParams) {
      source = 'meta_ads'
    } else if (hasIgOrganic) {
      source = 'instagram'
    }

    // Clave de sesión aislada a prueba de navegadores privados (Safari / IG in-app browser)
    const sigDetail = utmCampaign || utmSource || (fbclid ? fbclid.slice(0, 12) : 'base')
    const sessionSignature = `looserfit_visit_tracked_${source}_${sigDetail}`

    if (trackedSignaturesMemory.has(sessionSignature)) return
    let alreadyInStorage = false
    try {
      alreadyInStorage = Boolean(sessionStorage.getItem(sessionSignature))
    } catch {
      // sessionStorage bloqueado en modo privado: usamos memoria
    }
    if (alreadyInStorage) return

    trackedSignaturesMemory.add(sessionSignature)
    try {
      sessionStorage.setItem(sessionSignature, 'true')
    } catch {
      // ignorar si sessionStorage está restringido
    }

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768

    if (typeof registrarEventoTraficoFn === 'function') {
      registrarEventoTraficoFn({
        type: 'visit',
        source,
        device: isMobile ? 'mobile' : 'desktop',
        path: window.location.pathname || '/',
        utmSource: utmSource || null,
        utmMedium: utmMedium || null,
        utmCampaign: utmCampaign || null,
        hasFbclid: Boolean(fbclid),
        referrer: document.referrer || null
      }).then((res) => {
        if (!res) {
          trackedSignaturesMemory.delete(sessionSignature)
          try { sessionStorage.removeItem(sessionSignature) } catch { /* ignore */ }
        }
      })
    }
  } catch {
    // Nunca interrumpir el renderizado de la tienda
  }
}
