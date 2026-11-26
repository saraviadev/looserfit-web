import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useCart } from '../../context/CartContext'
import { useAuth } from '../../context/AuthContext'
import { useBrand } from '../../context/BrandContext'
import { crearPedidoConBrand, crearPreferenciaPago } from '../../services/api'
import { trackInitiateCheckout } from '../../utils/pixel'
import './Checkout.css'

const PROVINCIAS = [
  'Buenos Aires', 'Capital Federal', 'Catamarca', 'Chaco', 'Chubut', 
  'Córdoba', 'Corrientes', 'Entre Ríos', 'Formosa', 'Jujuy', 
  'La Pampa', 'La Rioja', 'Mendoza', 'Misiones', 'Neuquén', 
  'Río Negro', 'Salta', 'San Juan', 'San Luis', 'Santa Cruz', 
  'Santa Fe', 'Santiago del Estero', 'Tierra del Fuego', 'Tucumán'
]

export default function Checkout() {
  const navigate = useNavigate()
  const { brand } = useBrand()
  const basePath = brand?.slug === 'sport' ? '/sport' : ''
  const [metodoPago, setMetodoPago] = useState('mercadopago')

  const { user } = useAuth()
  const { items, subtotal, clearCart } = useCart()
  const [tipoEnvio, setTipoEnvio] = useState('sucursal')
  const shippingCost = tipoEnvio === 'domicilio' ? 11000 : 7500
  const totalWithShipping = subtotal + shippingCost

  const checkoutTrackedRef = useRef(false)

  useEffect(() => {
    if (!checkoutTrackedRef.current && items && items.length > 0) {
      checkoutTrackedRef.current = true
      const totalUnidades = items.reduce((acc, i) => acc + Number(i.cantidad || 1), 0)
      trackInitiateCheckout(totalWithShipping, totalUnidades)
    }
  }, [items, totalWithShipping])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [form, setForm] = useState({
    nombreCompleto: '',
    provincia: '',
    localidad: '',
    direccionSucursal: '',
    email: '',
    telefono: '',
    dni: '',
    calleNumero: '',
    pisoDepto: '',
    codigoPostal: '',
  })



  const productosPedido = useMemo(() => items.map(i => ({
    productoId: i._id,
    nombre: i.nombre,
    cantidad: i.cantidad,
    precio: i.precio,
    talle: i.talle || '',
    imagen: i.imagen || '',
  })), [items])
  
  useEffect(() => {
    if (user && !form.nombreCompleto) {
      setTimeout(() => {
        setForm(prev => ({
          ...prev,
          nombreCompleto: user.nombre || '',
          email: user.email || ''
        }))
      }, 0)
    }
  }, [user, form.nombreCompleto])

  // Calculate shipping cost synchronously (derived state)

  const handleChange = (e) => {
    const { name, value } = e.target
    setForm(prev => {
      const next = { ...prev, [name]: value }
      if (name === 'provincia') {
        next.localidad = ''
        next.direccionSucursal = ''
      }
      return next
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (!items.length) return setError('No hay productos en el carrito.')
    const dniClean = (form.dni || '').replace(/\D/g, '')
    if (!dniClean || dniClean.length < 7 || dniClean.length > 8) {
      return setError('DNI inválido: ingresa un documento de 7 u 8 dígitos numéricos para Correo Argentino.')
    }

    const localidad = form.localidad.trim()
    const direccionSucursal = form.direccionSucursal.trim()
    const calleNumero = form.calleNumero.trim()

    const localidadValida = /^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s]{3,}$/
    if (!localidadValida.test(localidad)) {
      return setError('Localidad inválida: ingresa una localidad real.')
    }

    if (tipoEnvio === 'sucursal') {
      if (!direccionSucursal || direccionSucursal.trim().length < 3) {
        return setError('Dirección de sucursal inválida: ingresa una dirección válida.')
      }
    }

    if (tipoEnvio === 'domicilio' && !calleNumero) {
      return setError('Calle y número son obligatorios para envío a domicilio.')
    }

    const pedidoData = {
      productos: productosPedido,
      total: totalWithShipping,
      tipoEnvio,
      datosEnvio: form,
      usuario: user?._id
    }

    try {
      setLoading(true)
      const resp = await crearPedidoConBrand({
        ...pedidoData,
        paymentProvider: metodoPago,
        metodoPago
      })
      
      // Limpiamos carrito antes de irnos
      clearCart()

      // Guardamos el token de seguimiento localmente
      localStorage.setItem('looserfit_guest_token', resp.pedido.trackingToken)

      if (metodoPago === 'transferencia') {
        // Redirección directa a Pedido Éxito para abonar por alias y subir comprobante
        navigate(`${basePath}/pedido-exito?orderId=${resp.pedido._id}&token=${resp.pedido.trackingToken}`, {
          state: { pedido: resp.pedido }
        })
        return
      }

      // Flujo Mercado Pago: creamos preferencia y redirigimos
      const preference = await crearPreferenciaPago(resp.pedido._id, resp.pedido.trackingToken)
      window.location.href = preference.init_point
    } catch (err) {
      console.error('Error en checkout:', err);
      const msg = err.response?.data?.mensaje || err.message || 'No se pudo generar el pedido. Revisa los datos.';
      setError(msg)
      setLoading(false)
    }
  }

  return (
    <div className="checkout-page">
      <div className="container">
        <div className="checkout-header">
          <Link to={`${basePath}/carrito`} className="checkout-back">← Volver al carrito</Link>
          <h1>Checkout</h1>
        </div>

        <form className="checkout-form" onSubmit={handleSubmit}>
          <div className="checkout-layout">
            <section className="checkout-card">
              <h2>Datos de envío</h2>
              <div className="checkout-grid">
                <input name="nombreCompleto" placeholder="Nombre completo" value={form.nombreCompleto} onChange={handleChange} required />
                <input name="email" type="email" placeholder="Email" value={form.email} onChange={handleChange} required />
                <input name="telefono" placeholder="Teléfono" value={form.telefono} onChange={handleChange} required />
                <input name="dni" placeholder="DNI (para Correo Argentino)" value={form.dni} onChange={handleChange} required />
              </div>

              <div className="checkout-radio">
                <label><input type="radio" checked={tipoEnvio === 'sucursal'} onChange={() => setTipoEnvio('sucursal')} /> Retirar en sucursal</label>
                <label><input type="radio" checked={tipoEnvio === 'domicilio'} onChange={() => setTipoEnvio('domicilio')} /> Envío a domicilio</label>
              </div>

              <p style={{ margin: '0.6rem 0', color: '#333', fontSize: '0.9rem', lineHeight: '1.35' }}>
                Costo de envío: <strong>$7.500</strong> (sucursal) / <strong>$11.000</strong> (domicilio).
              </p>
              <p style={{ margin: '0 0 1rem', fontSize: '0.85rem', color: '#666' }}>
                Si no conocés la sucursal exacta, podés elegir una en el sitio oficial de Correo Argentino:
                {' '}<a href="https://www.correoargentino.com.ar/sucursal" target="_blank" rel="noreferrer">Buscar sucursales</a>.
              </p>

              {tipoEnvio === 'sucursal' ? (
                <div className="checkout-grid">
                  {/* Selector de provincia */}
                  <select
                    name="provincia"
                    value={form.provincia}
                    onChange={handleChange}
                    required
                    className="checkout-select"
                  >
                    <option value="">Seleccioná una provincia</option>
                    {PROVINCIAS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>

                  <input
                    name="localidad"
                    placeholder="Localidad / Ciudad"
                    value={form.localidad}
                    onChange={handleChange}
                    required
                  />

                  <input
                    name="direccionSucursal"
                    placeholder="Dirección o nombre de Sucursal Correo Argentino"
                    value={form.direccionSucursal}
                    onChange={handleChange}
                    required
                  />
                </div>
              ) : (
                <div className="checkout-grid">
                  <select
                    name="provincia"
                    value={form.provincia}
                    onChange={handleChange}
                    required
                    className="checkout-select"
                  >
                    <option value="">Seleccioná provincia</option>
                    {PROVINCIAS.map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <input name="localidad" placeholder="Localidad / Ciudad" value={form.localidad} onChange={handleChange} required />
                  <input name="calleNumero" placeholder="Calle y número" value={form.calleNumero} onChange={handleChange} required />
                  <input name="pisoDepto" placeholder="Piso/Depto (opcional)" value={form.pisoDepto} onChange={handleChange} />
                  <input name="codigoPostal" placeholder="Código postal" value={form.codigoPostal} onChange={handleChange} required />
                </div>
              )}

              <h2 style={{ marginTop: '1.5rem', marginBottom: '0.8rem' }}>Método de pago</h2>
              <div className="checkout-radio">
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', marginBottom: '0.4rem' }}>
                  <input 
                    type="radio" 
                    name="metodoPago" 
                    value="mercadopago" 
                    checked={metodoPago === 'mercadopago'} 
                    onChange={() => setMetodoPago('mercadopago')} 
                  />
                  <span><strong>Mercado Pago</strong> (Tarjetas de crédito/débito, dinero en cuenta)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                  <input 
                    type="radio" 
                    name="metodoPago" 
                    value="transferencia" 
                    checked={metodoPago === 'transferencia'} 
                    onChange={() => setMetodoPago('transferencia')} 
                  />
                  <span><strong>Transferencia Bancaria Directa</strong> (Alias: <code>looser.fit</code>)</span>
                </label>
              </div>

            </section>

            <aside className="checkout-card">
              <h2>Resumen</h2>
              {items.map(i => (
                <div key={`${i._id}-${i.talle}`} className="checkout-item">
                  <span>{i.nombre} x{i.cantidad}</span>
                  <span>${(i.precio * i.cantidad).toLocaleString('es-AR')}</span>
                </div>
              ))}
              <div className="checkout-total">
                <span>Subtotal</span>
                <span>${subtotal.toLocaleString('es-AR')}</span>
              </div>
              <div className="checkout-total">
                <span>Envío</span>
                <span>${shippingCost.toLocaleString('es-AR')}</span>
              </div>
              <div className="checkout-total" style={{ marginTop: '0.2rem', borderTop: '1px solid rgba(0,0,0,0.1)', paddingTop: '0.4rem' }}>
                <strong>Total</strong>
                <strong>${totalWithShipping.toLocaleString('es-AR')}</strong>
              </div>
              {error && <p className="checkout-error">{error}</p>}
              <button className="btn btn-filled checkout-btn" disabled={loading}>
                {loading ? 'Procesando...' : (metodoPago === 'transferencia' ? 'Confirmar Pedido (Transferencia)' : 'Pagar con Mercado Pago')}
              </button>
            </aside>
          </div>
        </form>
      </div>
    </div>
  )
}


