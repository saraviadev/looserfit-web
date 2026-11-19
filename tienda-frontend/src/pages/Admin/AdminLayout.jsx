
function IconUndo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 7v6h6" />
      <path d="M21 17a9 9 0 0 0-9-9 9 9 0 0 0-6 2.3L3 13" />
    </svg>
  )
}

import { useState, useEffect } from 'react'
import { Outlet, NavLink, useNavigate, Link, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { AdminBrandProvider, useAdminBrand } from '../../context/AdminBrandContext'
import { ALL_BRANDS } from '../../config/brandConfig'
import { getBrandConfig } from '../../config/siteConfig'
import { forgotPassword, resetPassword } from '../../services/api'
import './AdminLayout.css'

const LAST_ADMIN_EMAIL_KEY = 'looserfit_admin_last_email'

function IconEye({ open }) {
  return open ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
      <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
      <line x1="1" y1="1" x2="23" y2="23" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  )
}

export default function AdminLayout() {
  const { user, login, logout, loading } = useAuth()
  const [usuario, setUsuario] = useState(() => {
    try { return localStorage.getItem(LAST_ADMIN_EMAIL_KEY) || '' } catch { return '' }
  })
  const [contrasena, setContrasena] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [resetMode, setResetMode] = useState(false) // false | 'request' | 'confirm'
  const [resetCode, setResetCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [showNewPassword, setShowNewPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [successMsg, setSuccessMsg] = useState('')
  const [error, setError] = useState('')
  const [menuOpen, setMenuOpen] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()

  // Cerrar el drawer cada vez que cambia de página
  useEffect(() => {
    setTimeout(() => setMenuOpen(false), 0)
    document.body.style.overflow = ''
  }, [location])

  // Bloquear scroll del body cuando el menú mobile está abierto
  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [menuOpen])

  useEffect(() => {
    document.title = `Panel Admin — Looser`
    return () => { document.title = 'Looser Fit' }
  }, [])

  const handleLogin = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    try {
      const userData = await login(usuario, contrasena)
      if (!userData.isAdmin) {
        logout()
        setError('No tenés permisos de administrador.')
      } else {
        try {
          localStorage.setItem(LAST_ADMIN_EMAIL_KEY, userData.email || usuario.trim().toLowerCase())
        } catch { /* ignore */ }
        setError('')
      }
    } catch (err) {
      setError(err.message)
    }
  }

  const handleRequestReset = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setSubmitting(true)
    try {
      const res = await forgotPassword(usuario)
      setSuccessMsg(res.message || 'Te enviamos un código de 6 dígitos a tu email.')
      setResetMode('confirm')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleConfirmReset = async (e) => {
    e.preventDefault()
    setError('')
    setSuccessMsg('')
    setSubmitting(true)
    try {
      await resetPassword(usuario, resetCode, newPassword)
      setResetMode(false)
      setResetCode('')
      setNewPassword('')
      setContrasena('')
      setSuccessMsg('Contraseña actualizada. Ya podés iniciar sesión.')
    } catch (err) {
      setError(err.message)
    } finally {
      setSubmitting(false)
    }
  }

  const handleLogout = () => {
    logout()
    navigate('/admin')
  }

  const openMenu = () => setMenuOpen(true)
  const closeMenu = () => setMenuOpen(false)

  if (loading) {
    return (
      <div className="admin-loading">
        <p>Cargando...</p>
      </div>
    )
  }

  // Soporte de previsualización local en localhost (?preview=dev)
  const isLocalHost = typeof window !== 'undefined' && (
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1'
  )
  const params = new URLSearchParams(location.search)
  if (isLocalHost && params.get('preview') === 'dev') {
    try { sessionStorage.setItem('looser_preview_dev', 'true') } catch { /* ignore */ }
  }
  const isLocalPreview = isLocalHost && (
    params.get('preview') === 'dev' ||
    (typeof window !== 'undefined' && sessionStorage.getItem('looser_preview_dev') === 'true')
  )

  // ── LOGIN ──
  if ((!user || !user.isAdmin) && !isLocalPreview) {
    return (
      <div className="admin-login">
        <div className="admin-login__box">
          <div className="admin-login__logo">
            <img src="/logo3.0.png" alt="Looser" />
          </div>
          <h2 className="admin-login__title">Panel Admin</h2>
          <p className="admin-login__sub">
            {resetMode ? 'Restablecer contraseña' : 'Ingresá a tu panel de control'}
          </p>

          {!resetMode && (
            <form onSubmit={handleLogin} className="admin-login__form">
              <div className="admin-field">
                <label>Email</label>
                <input
                  type="email"
                  value={usuario}
                  onChange={e => setUsuario(e.target.value)}
                  placeholder="tu@email.com"
                  autoComplete="username"
                  required
                />
              </div>
              <div className="admin-field">
                <label>Contraseña</label>
                <div className="admin-password-wrap">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={contrasena}
                    onChange={e => setContrasena(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    <IconEye open={showPassword} />
                  </button>
                </div>
              </div>
              {error && <p className="admin-login__error">{error}</p>}
              {successMsg && <p className="admin-login__success">{successMsg}</p>}
              <button type="submit" className="admin-login__btn">
                Entrar al Panel
              </button>
              <button
                type="button"
                className="admin-login__forgot"
                onClick={() => {
                  setResetMode('request')
                  setError('')
                  setSuccessMsg('')
                }}
              >
                ¿Olvidaste tu contraseña?
              </button>
            </form>
          )}

          {resetMode === 'request' && (
            <form onSubmit={handleRequestReset} className="admin-login__form">
              <div className="admin-field">
                <label>Email de tu cuenta</label>
                <input
                  type="email"
                  value={usuario}
                  onChange={e => setUsuario(e.target.value)}
                  placeholder="tu@email.com"
                  autoComplete="username"
                  required
                />
              </div>
              {error && <p className="admin-login__error">{error}</p>}
              <button type="submit" className="admin-login__btn" disabled={submitting}>
                {submitting ? 'Enviando...' : 'Enviar código al email'}
              </button>
              <button
                type="button"
                className="admin-login__forgot"
                onClick={() => {
                  setResetMode(false)
                  setError('')
                  setSuccessMsg('')
                }}
              >
                ← Volver al inicio de sesión
              </button>
            </form>
          )}

          {resetMode === 'confirm' && (
            <form onSubmit={handleConfirmReset} className="admin-login__form">
              {successMsg && <p className="admin-login__success">{successMsg}</p>}
              <div className="admin-field">
                <label>Código de 6 dígitos</label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={resetCode}
                  onChange={e => setResetCode(e.target.value)}
                  placeholder="123456"
                  required
                />
              </div>
              <div className="admin-field">
                <label>Nueva contraseña</label>
                <div className="admin-password-wrap">
                  <input
                    type={showNewPassword ? 'text' : 'password'}
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    autoComplete="new-password"
                    minLength={6}
                    required
                  />
                  <button
                    type="button"
                    className="admin-password-toggle"
                    onClick={() => setShowNewPassword(v => !v)}
                    aria-label={showNewPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                    title={showNewPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
                  >
                    <IconEye open={showNewPassword} />
                  </button>
                </div>
              </div>
              {error && <p className="admin-login__error">{error}</p>}
              <button type="submit" className="admin-login__btn" disabled={submitting}>
                {submitting ? 'Guardando...' : 'Cambiar contraseña'}
              </button>
              <button
                type="button"
                className="admin-login__forgot"
                onClick={() => {
                  setResetMode(false)
                  setError('')
                  setSuccessMsg('')
                }}
              >
                ← Volver al inicio de sesión
              </button>
            </form>
          )}
        </div>
      </div>
    )
  }

  // ── PANEL ──
  return (
    <AdminBrandProvider>
      <AdminPanelContent
        menuOpen={menuOpen}
        openMenu={openMenu}
        closeMenu={closeMenu}
        handleLogout={handleLogout}
      />
    </AdminBrandProvider>
  )
}

// Componente interno que consume el AdminBrandContext
function AdminPanelContent({ menuOpen, openMenu, closeMenu, handleLogout }) {
  const { activeBrand, switchBrand } = useAdminBrand()
  const brandConfig = getBrandConfig(activeBrand)

  return (
    <div className={`admin-wrapper ${menuOpen ? 'admin-wrapper--menu-open' : ''}`}>

      {/* Overlay para cerrar en mobile — solo se renderiza si está abierto */}
      <div
        className="admin-sidebar-overlay"
        onClick={closeMenu}
        aria-hidden="true"
      />

      {/* ── SIDEBAR ── */}
      <aside className="admin-sidebar">
        <div className="admin-sidebar__top">
          <img src={brandConfig.assets.logo} alt={brandConfig.name} className="admin-sidebar__logo" />
          <span className="admin-sidebar__tag">Admin</span>
          <button className="admin-sidebar__close" onClick={closeMenu}>✕</button>
        </div>

        {/* ── Selector de marca ── */}
        <div className="admin-brand-selector">
          {ALL_BRANDS.map(b => (
            <button
              key={b.slug}
              type="button"
              className={`admin-brand-btn ${activeBrand === b.slug ? 'admin-brand-btn--active' : ''}`}
              onClick={() => switchBrand(b.slug)}
            >
              {b.name}
            </button>
          ))}
        </div>

        <nav className="admin-nav">
          <NavLink
            to="/admin"
            end
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
            }
          >
            <IconGrid /> Panel
          </NavLink>

          <NavLink
            to="/admin/productos"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
            }
          >
            <IconBox /> Productos
          </NavLink>

          <NavLink
            to="/admin/home"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
            }
          >
            <IconHome /> Home
          </NavLink>

          <NavLink
            to="/admin/pedidos"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
            }
          >
            <IconOrders /> Pedidos
          </NavLink>

          <NavLink
            to="/admin/arrepentimientos"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
            }
          >
            <IconUndo /> Arrepentimiento
          </NavLink>

          <NavLink
            to="/admin/newsletter"
            className={({ isActive }) =>
              `admin-nav__link ${isActive ? 'admin-nav__link--active' : ''}`
            }
          >
            <IconMail /> Noticias
          </NavLink>
        </nav>

        <div className="admin-sidebar__bottom">
          <Link to="/" className="admin-sidebar__back">
            ← Volver a la tienda
          </Link>
          <button className="admin-sidebar__logout" onClick={handleLogout}>
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* ── CONTENIDO ── */}
      <div className="admin-content">

        {/* Topbar */}
        <div className="admin-topbar">
          <button
            className="admin-menu-toggle"
            onClick={openMenu}
            aria-label="Abrir menú"
          >
            <IconMenu />
          </button>

          <span className="admin-topbar__title">
            {brandConfig.name} <span style={{ opacity: 0.45, fontSize: '0.8em' }}>Admin 👑</span>
          </span>

          <div className="admin-topbar__avatar">
            <img src={brandConfig.assets.adminAvatar} alt={brandConfig.name} />
          </div>
        </div>

        {/* Cuerpo */}
        <div className="admin-body">
          <Outlet />
        </div>
      </div>

    </div>
  )
}

/* ── ÍCONOS ── */
function IconGrid() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  )
}

function IconBox() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
    </svg>
  )
}

function IconOrders() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M9 3h6" />
      <rect x="4" y="5" width="16" height="16" rx="2" />
      <path d="M8 10h8M8 14h8" />
    </svg>
  )
}

function IconHome() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5 9.5V21h14V9.5" />
    </svg>
  )
}

function IconMail() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
      <polyline points="22,6 12,13 2,6" />
    </svg>
  )
}

function IconMenu() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}