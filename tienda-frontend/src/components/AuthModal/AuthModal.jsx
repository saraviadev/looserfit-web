import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { useBrand } from '../../context/BrandContext'
import { getBrandConfig } from '../../config/siteConfig'
import { forgotPassword, resetPassword } from '../../services/api'
import './AuthModal.css'

export default function AuthModal({ onClose }) {
  const { user, login, register, logout } = useAuth()
  const { brand } = useBrand()
  const brandConfig = getBrandConfig(brand?.slug)
  const navigate = useNavigate()
  const [view, setView] = useState('login') // 'login' | 'register' | 'recover' | 'recover-confirm'
  const [form, setForm] = useState({ email: '', password: '', nombre: '', confirm: '', code: '', newPassword: '' })
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const handleChange = (e) => {
    setForm(p => ({ ...p, [e.target.name]: e.target.value }))
    setMsg(''); setError('')
  }

  const handleLogin = async (e) => {
    e.preventDefault()
    try {
      await login(form.email, form.password)
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRegister = async (e) => {
    e.preventDefault()
    if (form.password !== form.confirm) return setError('Las contraseñas no coinciden.')
    
    try {
      await register({ nombre: form.nombre, email: form.email, password: form.password })
      onClose()
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRecover = async (e) => {
    e.preventDefault()
    setError('')
    setMsg('')
    setSubmitting(true)
    try {
      const res = await forgotPassword(form.email)
      setMsg(res.message || 'Te enviamos un código de 6 dígitos a tu email.')
      setView('recover-confirm')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmRecover = async (e) => {
    e.preventDefault()
    setError('')
    setMsg('')
    setSubmitting(true)
    try {
      await resetPassword(form.email, form.code, form.newPassword)
      setForm(p => ({ ...p, password: '', code: '', newPassword: '' }))
      setView('login')
      setMsg('Contraseña actualizada. Ya podés iniciar sesión.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="auth-overlay" onClick={onClose}>
      <div className="auth-modal" onClick={e => e.stopPropagation()}>
        {/* Header */}
        <div className="auth-modal__header">
          <img src={brandConfig.assets.logo} alt={brandConfig.name} className="auth-modal__logo" />
          <button className="auth-modal__close" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>

        {/* ── LOGUEADO ── */}
        {user ? (
          <div className="auth-form" style={{ textAlign: 'center', padding: '1rem 0' }}>
            <h3 className="auth-recover__title">¡Hola, {user.nombre}!</h3>
            <p className="auth-recover__desc">Ya iniciaste sesión en {brandConfig.name}.</p>
            
            {user.isAdmin && (
              <button 
                className="auth-btn" 
                style={{ background: '#7b1fa2', marginBottom: '1rem' }}
                onClick={() => { navigate('/admin'); onClose(); }}
              >
                Panel de Admin
              </button>
            )}

            <button 
              className="auth-btn" 
              style={{ background: '#c0392b' }}
              onClick={() => { logout(); onClose(); }}
            >
              Cerrar sesión
            </button>
          </div>
        ) : (
          <>
            {/* Tabs */}
            {view !== 'recover' && view !== 'recover-confirm' && (
              <div className="auth-tabs">
                <button
                  className={`auth-tab ${view === 'login' ? 'auth-tab--active' : ''}`}
                  onClick={() => { setView('login'); setMsg(''); setError('') }}
                >
                  Iniciar sesión
                </button>
                <button
                  className={`auth-tab ${view === 'register' ? 'auth-tab--active' : ''}`}
                  onClick={() => { setView('register'); setMsg(''); setError('') }}
                >
                  Crear cuenta
                </button>
              </div>
            )}

            {/* ── LOGIN ── */}
            {view === 'login' && (
              <form className="auth-form" onSubmit={handleLogin}>
                <div className="auth-field">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="tu@email.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Contraseña</label>
                  <input
                    type="password"
                    name="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="current-password"
                    required
                  />
                </div>
                {error && <p className="auth-error">{error}</p>}
                {msg   && <p className="auth-msg">{msg}</p>}
                <button type="submit" className="auth-btn">Entrar</button>
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => { setView('recover'); setMsg(''); setError('') }}
                >
                  ¿Olvidaste tu contraseña?
                </button>
              </form>
            )}

            {/* ── REGISTRO ── */}
            {view === 'register' && (
              <form className="auth-form" onSubmit={handleRegister}>
                <div className="auth-field">
                  <label>Nombre completo</label>
                  <input
                    type="text"
                    name="nombre"
                    placeholder="Tu nombre"
                    value={form.nombre}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="tu@email.com"
                    value={form.email}
                    onChange={handleChange}
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Contraseña</label>
                  <input
                    type="password"
                    name="password"
                    placeholder="••••••••"
                    value={form.password}
                    onChange={handleChange}
                    autoComplete="new-password"
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Confirmar contraseña</label>
                  <input
                    type="password"
                    name="confirm"
                    placeholder="••••••••"
                    value={form.confirm}
                    onChange={handleChange}
                    required
                  />
                </div>
                {error && <p className="auth-error">{error}</p>}
                <button type="submit" className="auth-btn">Crear cuenta</button>
                <p className="auth-legal">
                  Al registrarte, aceptás nuestros términos y condiciones y el envío 
                  de novedades y promociones de {brandConfig.name}.
                </p>
              </form>
            )}

            {/* ── RECUPERAR (PASO 1: ENVIAR CÓDIGO) ── */}
            {view === 'recover' && (
              <form className="auth-form" onSubmit={handleRecover}>
                <h3 className="auth-recover__title">Recuperar contraseña</h3>
                <p className="auth-recover__desc">
                  Ingresá tu email y te enviaremos un código de 6 dígitos para restablecer tu contraseña.
                </p>
                <div className="auth-field">
                  <label>Email</label>
                  <input
                    type="email"
                    name="email"
                    placeholder="tu@email.com"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                </div>
                {error && <p className="auth-error">{error}</p>}
                {msg   && <p className="auth-msg">{msg}</p>}
                <button type="submit" className="auth-btn" disabled={submitting}>
                  {submitting ? 'Enviando...' : 'Enviar código'}
                </button>
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => { setView('login'); setMsg(''); setError('') }}
                >
                  ← Volver al inicio de sesión
                </button>
              </form>
            )}

            {/* ── RECUPERAR (PASO 2: CONFIRMAR CÓDIGO) ── */}
            {view === 'recover-confirm' && (
              <form className="auth-form" onSubmit={handleConfirmRecover}>
                <h3 className="auth-recover__title">Confirmar código</h3>
                <p className="auth-recover__desc">
                  Ingresá el código de 6 dígitos que enviamos a {form.email} y tu nueva contraseña.
                </p>
                <div className="auth-field">
                  <label>Código de 6 dígitos</label>
                  <input
                    type="text"
                    name="code"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="123456"
                    value={form.code}
                    onChange={handleChange}
                    required
                  />
                </div>
                <div className="auth-field">
                  <label>Nueva contraseña</label>
                  <input
                    type="password"
                    name="newPassword"
                    placeholder="Mínimo 6 caracteres"
                    minLength={6}
                    value={form.newPassword}
                    onChange={handleChange}
                    required
                  />
                </div>
                {error && <p className="auth-error">{error}</p>}
                {msg   && <p className="auth-msg">{msg}</p>}
                <button type="submit" className="auth-btn" disabled={submitting}>
                  {submitting ? 'Guardando...' : 'Cambiar contraseña'}
                </button>
                <button
                  type="button"
                  className="auth-link"
                  onClick={() => { setView('login'); setMsg(''); setError('') }}
                >
                  ← Volver al inicio de sesión
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  )
}
