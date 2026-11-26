import { useState, useEffect, useCallback } from 'react'
import { getSolicitudesArrepentimiento, actualizarEstadoArrepentimiento } from '../../services/api'
import { useAdminBrand } from '../../context/AdminBrandContext'
import { useToast } from '../../context/ToastContext'
import './Admin.css'

const STATUS_BADGE_MAP = {
  Recibido: 'pendiente',
  EnRevision: 'empaquetado',
  Procesado: 'pagado',
  Rechazado: 'cancelado'
}

export default function AdminArrepentimientos() {
  const { activeBrand } = useAdminBrand()
  const [solicitudes, setSolicitudes] = useState([])
  const [loading, setLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState('todos')
  const [updatingId, setUpdatingId] = useState(null)
  const { toast, confirmModal } = useToast()

  const cargarSolicitudes = useCallback(async () => {
    try {
      setLoading(true)
      const data = await getSolicitudesArrepentimiento({ brand: activeBrand })
      setSolicitudes(data)
    } catch (err) {
      toast.error(err.message || 'Error al cargar solicitudes de arrepentimiento')
    } finally {
      setLoading(false)
    }
  }, [activeBrand, toast])

  useEffect(() => {
    cargarSolicitudes()
  }, [cargarSolicitudes])

  const handleCambiarEstado = async (id, nuevoEstado) => {
    const confirmed = await confirmModal({
      title: 'Actualizar Estado de Revocación',
      message: `¿Confirmás el cambio de estado a "${nuevoEstado}"?`,
      confirmText: 'Actualizar',
      cancelText: 'Cancelar'
    })

    if (!confirmed) return

    try {
      setUpdatingId(id)
      await actualizarEstadoArrepentimiento(id, nuevoEstado, 'Actualizado desde panel admin')
      toast.success(`Solicitud actualizada a "${nuevoEstado}"`)
      await cargarSolicitudes()
    } catch (err) {
      toast.error(err.message || 'Error al actualizar estado')
    } finally {
      setUpdatingId(null)
    }
  }

  const filtradas = solicitudes.filter(s => {
    if (statusFilter === 'todos') return true
    return s.status === statusFilter
  })

  return (
    <div className="admin-page">
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title">Botón de Arrepentimiento (Disp. 954/2025)</h2>
          <p className="admin-page-sub">
            Gestión y trazabilidad de solicitudes de revocación de compra conforme a Ley N° 24.240
          </p>
        </div>
        <button
          type="button"
          className="admin-btn-secondary"
          onClick={cargarSolicitudes}
          disabled={loading}
        >
          {loading ? 'Cargando...' : '↺ Actualizar'}
        </button>
      </div>

      {/* Filtros */}
      <div className="traffic-range-tabs" style={{ marginBottom: '1.25rem' }}>
        {['todos', 'Recibido', 'EnRevision', 'Procesado', 'Rechazado'].map(st => (
          <button
            key={st}
            type="button"
            className={`traffic-tab ${statusFilter === st ? 'traffic-tab--active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st === 'todos' ? 'Todas' : st}
          </button>
        ))}
      </div>

      {loading ? (
        <p className="admin-loading">Cargando solicitudes...</p>
      ) : filtradas.length === 0 ? (
        <div className="admin-card">
          <p className="admin-empty" style={{ padding: '1.5rem 0' }}>
            No hay solicitudes de arrepentimiento registradas en esta categoría.
          </p>
        </div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Código Trámite</th>
                <th>Fecha</th>
                <th>Cliente</th>
                <th>Email</th>
                <th>N° Pedido</th>
                <th>Motivo</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map(s => (
                <tr key={s._id}>
                  <td className="table-mono">
                    <strong>{s.requestNumber}</strong>
                  </td>
                  <td className="table-mono">
                    {new Date(s.createdAt).toLocaleDateString('es-AR', {
                      day: '2-digit', month: '2-digit', year: 'numeric'
                    })}
                  </td>
                  <td>{s.customerName}</td>
                  <td>{s.customerEmail}</td>
                  <td className="table-mono">
                    <strong>{s.orderNumber || (s.orderId?.orderNumber) || 'N/A'}</strong>
                  </td>
                  <td>
                    <span title={s.message || ''} style={{ cursor: s.message ? 'help' : 'default' }}>
                      {s.reason}
                    </span>
                  </td>
                  <td>
                    <span className={`order-status order-status--${STATUS_BADGE_MAP[s.status] || 'pendiente'}`}>
                      {s.status}
                    </span>
                  </td>
                  <td>
                    <select
                      value={s.status}
                      disabled={updatingId === s._id}
                      onChange={e => handleCambiarEstado(s._id, e.target.value)}
                      style={{
                        background: 'var(--white)',
                        color: 'var(--black)',
                        border: 'var(--border-thin)',
                        padding: '4px 8px',
                        fontSize: '0.82rem'
                      }}
                    >
                      <option value="Recibido">Recibido</option>
                      <option value="EnRevision">En Revisión</option>
                      <option value="Procesado">Procesado</option>
                      <option value="Rechazado">Rechazado</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
