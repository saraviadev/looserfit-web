import { useEffect, useState, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getProductos, getTrafficStats, registrarEventoTrafico, clearTrafficStats } from '../../services/api'
import { useAdminBrand } from '../../context/AdminBrandContext'
import './Admin.css'

const SOURCE_LABELS = {
  meta_ads:  { label: 'Anuncio (Meta Ads)', badgeClass: 'traffic-badge--ads' },
  instagram: { label: 'Instagram (Bio / Orgánico)', badgeClass: 'traffic-badge--ig' },
  direct:    { label: 'Directo / Otros', badgeClass: 'traffic-badge--direct' }
}

export default function AdminDashboard() {
  const { activeBrand } = useAdminBrand()
  const [productos, setProductos] = useState([])
  const [loading,   setLoading]   = useState(true)

  const [traffic, setTraffic] = useState(null)
  const [trafficLoading, setTrafficLoading] = useState(true)
  const [range, setRange] = useState('last7d')
  const [copiedLink, setCopiedLink] = useState(false)
  const [simulating, setSimulating] = useState(false)

  const loadTraffic = useCallback(async () => {
    setTrafficLoading(true)
    try {
      const data = await getTrafficStats(activeBrand)
      setTraffic(data)
    } catch {
      // mantener estado previo si falla
    } finally {
      setTrafficLoading(false)
    }
  }, [activeBrand])

  useEffect(() => {
    setLoading(true)
    getProductos({}, activeBrand)
      .then(data => { setProductos(data); setLoading(false) })
      .catch(() => setLoading(false))
  }, [activeBrand])

  useEffect(() => {
    loadTraffic()
  }, [loadTraffic])

  const totalStock = productos.reduce((s, p) => s + (p.stock || 0), 0)
  const sinStock   = productos.filter(p => p.stock === 0).length
  const publicados = productos.filter(p => p.publicado).length

  const stats = [
    { label: 'Productos totales', value: loading ? '...' : productos.length },
    { label: 'Publicados',        value: loading ? '...' : publicados },
    { label: 'Sin stock',         value: loading ? '...' : sinStock },
    { label: 'Unidades totales',  value: loading ? '...' : totalStock },
  ]

  const currentBucket = traffic?.summary?.[range] || {
    totalVisits: 0,
    metaAdsVisits: 0,
    instagramVisits: 0,
    directVisits: 0,
    whatsappClicks: 0
  }

  const adsPercent = currentBucket.totalVisits > 0
    ? Math.round((currentBucket.metaAdsVisits / currentBucket.totalVisits) * 100)
    : 0

  const adTrackingUrl = activeBrand === 'sport'
    ? 'https://www.looserfit.com/sport?utm_source=meta_ads&utm_medium=anuncio'
    : 'https://www.looserfit.com/?utm_source=meta_ads&utm_medium=anuncio'

  const handleCopyAdUrl = () => {
    navigator.clipboard.writeText(adTrackingUrl)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 2200)
  }

  const handleSimulateAdVisit = async () => {
    setSimulating(true)
    try {
      await registrarEventoTrafico({
        type: 'visit',
        source: 'meta_ads',
        device: 'mobile',
        path: '/',
        utmSource: 'meta_ads',
        utmMedium: 'anuncio',
        utmCampaign: 'campana_ig_drop',
        hasFbclid: true,
        brand: activeBrand
      })
      await loadTraffic()
    } finally {
      setSimulating(false)
    }
  }

  const handleClearTraffic = async () => {
    setSimulating(true)
    try {
      await clearTrafficStats(activeBrand)
      await loadTraffic()
    } finally {
      setSimulating(false)
    }
  }

  const formatDate = (iso) => {
    if (!iso) return '-'
    const d = new Date(iso)
    return d.toLocaleString('es-AR', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <div className="admin-dashboard">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title">Panel General</h2>
          <p className="admin-page-sub">Resumen de inventario, tráfico web y rendimiento de anuncios</p>
        </div>
        <Link to="/admin/productos/nuevo" className="admin-btn-primary">
          + Agregar Producto
        </Link>
      </div>

      {/* ── SECCIÓN TRÁFICO Y META ADS ── */}
      <div className="admin-section traffic-panel">
        <div className="traffic-panel__header">
          <div>
            <h3 className="admin-section__title" style={{ marginBottom: '0.2rem', borderBottom: 'none', paddingBottom: 0 }}>
              Visitas a la Web y Origen (Meta Ads vs Orgánico)
            </h3>
            <p className="traffic-panel__sub">
              Detecta automáticamente quiénes entraron tocando un anuncio pago (`fbclid` / `utm`) y quiénes entraron desde el perfil o link directo.
            </p>
          </div>

          <div className="traffic-range-tabs">
            {[
              { id: 'today',  label: 'Hoy' },
              { id: 'last7d', label: '7 días' },
              { id: 'last30d', label: '30 días' },
              { id: 'all',    label: 'Total' }
            ].map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`traffic-tab ${range === tab.id ? 'traffic-tab--active' : ''}`}
                onClick={() => setRange(tab.id)}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              className="traffic-tab"
              onClick={loadTraffic}
              title="Actualizar datos"
            >
              ↻
            </button>
          </div>
        </div>

        {/* Tarjetas de métricas de visitas */}
        <div className="traffic-stats-grid">
          <div className="traffic-stat-card traffic-stat-card--highlight">
            <div className="traffic-stat-card__top">
              <span className="traffic-stat-card__label">Entraron por Anuncio (Meta Ads)</span>
              <span className="traffic-stat-card__pill">{adsPercent}% del tráfico</span>
            </div>
            <span className="traffic-stat-card__value">
              {trafficLoading ? '...' : currentBucket.metaAdsVisits}
            </span>
            <span className="traffic-stat-card__hint">
              Visitas desde publicidad paga de Instagram / Facebook
            </span>
          </div>

          <div className="traffic-stat-card">
            <span className="traffic-stat-card__label">Instagram (Bio / Orgánico)</span>
            <span className="traffic-stat-card__value">
              {trafficLoading ? '...' : currentBucket.instagramVisits}
            </span>
            <span className="traffic-stat-card__hint">
              Entraron desde biografía o historias sin anuncio
            </span>
          </div>

          <div className="traffic-stat-card">
            <span className="traffic-stat-card__label">Entrada Directa / Otros</span>
            <span className="traffic-stat-card__value">
              {trafficLoading ? '...' : currentBucket.directVisits}
            </span>
            <span className="traffic-stat-card__hint">
              Escribieron looserfit.com o entraron desde Google
            </span>
          </div>

          <div className="traffic-stat-card">
            <span className="traffic-stat-card__label">Clics al Grupo de WhatsApp</span>
            <span className="traffic-stat-card__value">
              {trafficLoading ? '...' : currentBucket.whatsappClicks}
            </span>
            <span className="traffic-stat-card__hint">
              Tocaron el cartel de Comunidad VIP en el inicio
            </span>
          </div>
        </div>

        {/* Barra con Link recomendado para pegar en Meta Ads */}
        <div className="traffic-adlink-bar">
          <div className="traffic-adlink-bar__info">
            <strong>Link para usar en tus anuncios de Meta Ads:</strong>
            <span>
              La web ya detecta el código <code>fbclid</code> automático de Meta, pero si pegás este link en el anuncio la detección es 100% exacta incluso en navegadores con bloqueo:
            </span>
            <code className="traffic-adlink-bar__url">{adTrackingUrl}</code>
          </div>
          <div className="traffic-adlink-bar__actions">
            <button
              type="button"
              className="admin-btn-primary admin-btn-sm"
              onClick={handleCopyAdUrl}
            >
              {copiedLink ? '✓ Link copiado' : 'Copiar link para anuncio'}
            </button>
            <button
              type="button"
              className="admin-btn-secondary admin-btn-sm"
              onClick={handleSimulateAdVisit}
              disabled={simulating}
            >
              {simulating ? 'Procesando...' : '+ Probar visita de Anuncio'}
            </button>
            {currentBucket.totalVisits > 0 && (
              <button
                type="button"
                className="admin-btn-secondary admin-btn-sm"
                onClick={handleClearTraffic}
                disabled={simulating}
                title="Poner el contador en cero"
              >
                Reiniciar a 0
              </button>
            )}
          </div>
        </div>

        {/* Tabla de últimas visitas en tiempo real */}
        <div className="traffic-recent">
          <div className="traffic-recent__header">
            <h4>Últimas visitas registradas ({currentBucket.totalVisits} en el período seleccionado)</h4>
          </div>
          <div className="admin-table-wrap" style={{ marginBottom: 0 }}>
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Origen detectado</th>
                  <th>Dispositivo</th>
                  <th>Página</th>
                  <th>Detalle / Campaña</th>
                </tr>
              </thead>
              <tbody>
                {trafficLoading ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '1.2rem' }}>
                      Cargando registro de visitas...
                    </td>
                  </tr>
                ) : !traffic?.recentVisits?.length ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: '1.2rem', color: '#78736a' }}>
                      Todavía no hay visitas registradas. Tocá «+ Probar visita de Anuncio» o abrí la tienda para verlas aparecer en vivo.
                    </td>
                  </tr>
                ) : (
                  traffic.recentVisits.map((v) => {
                    const srcInfo = SOURCE_LABELS[v.source] || SOURCE_LABELS.direct
                    const detail = [
                      v.utmCampaign ? `Campaña: ${v.utmCampaign}` : null,
                      v.hasFbclid ? 'Meta Click ID (fbclid)' : null,
                      v.utmSource ? `utm: ${v.utmSource}` : null
                    ].filter(Boolean).join(' · ') || 'Entrada estándar'

                    return (
                      <tr key={v._id}>
                        <td className="table-mono">{formatDate(v.createdAt)}</td>
                        <td>
                          <span className={`traffic-badge ${srcInfo.badgeClass}`}>
                            {srcInfo.label}
                          </span>
                        </td>
                        <td className="table-mono">
                          {v.device === 'mobile' ? 'Celular' : 'PC / Escritorio'}
                        </td>
                        <td className="table-mono">{v.path || '/'}</td>
                        <td style={{ fontSize: '0.8rem', color: '#555' }}>{detail}</td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Stats de Inventario */}
      <div className="dashboard-stats">
        {stats.map((s, i) => (
          <div key={i} className="stat-card">
            <span className="stat-card__value">{s.value}</span>
            <span className="stat-card__label">{s.label}</span>
          </div>
        ))}
      </div>

      {/* Últimos productos */}
      <div className="admin-section">
        <h3 className="admin-section__title">Últimos productos cargados</h3>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Producto</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {loading
                ? Array.from({length: 3}).map((_, i) => (
                    <tr key={i}>
                      <td colSpan={5}>
                        <div className="skeleton" style={{height: 24, borderRadius: 2}} />
                      </td>
                    </tr>
                  ))
                : productos.slice(0, 5).map(p => (
                    <tr key={p._id}>
                      <td className="table-product">
                        {p.imagenes?.[0] && (
                          <img src={p.imagenes[0]} alt={p.nombre} className="table-thumb" />
                        )}
                        <span>{p.nombre}</span>
                      </td>
                      <td className="table-mono">${p.precio?.toLocaleString('es-AR')}</td>
                      <td className="table-mono">{p.stock}</td>
                      <td>
                        <span className={`status-badge ${p.publicado ? 'status-badge--ok' : 'status-badge--off'}`}>
                          {p.publicado ? 'Activo' : 'Oculto'}
                        </span>
                      </td>
                      <td>
                        <Link
                          to={`/admin/productos/editar/${p._id}`}
                          className="table-link"
                        >
                          Editar
                        </Link>
                      </td>
                    </tr>
                  ))
              }
            </tbody>
          </table>
        </div>
        <Link to="/admin/productos" className="admin-ver-todos">
          Ver todos los productos →
        </Link>
      </div>
    </div>
  )
}
