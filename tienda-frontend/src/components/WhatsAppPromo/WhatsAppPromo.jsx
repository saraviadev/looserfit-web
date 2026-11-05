import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { registrarEventoTrafico } from '../../services/api'
import './WhatsAppPromo.css'

const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/Kdz5oNcPWx97qbg7QeV8AG'

export default function WhatsAppPromo() {
  const location = useLocation()
  const [visible, setVisible] = useState(false)
  const [dismissed, setDismissed] = useState(false)

  // Solo mostrar en la página principal (/ o /sport)
  const isHomePage =
    location.pathname === '/' ||
    location.pathname === '/sport' ||
    location.pathname === '/sport/'

  useEffect(() => {
    if (!isHomePage || dismissed) {
      return
    }

    // Aparece suavemente a los 3.5 segundos
    const timer = setTimeout(() => {
      setVisible(true)
    }, 3500)

    return () => {
      clearTimeout(timer)
      setVisible(false)
    }
  }, [isHomePage, dismissed])

  const handleClose = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setVisible(false)
    setTimeout(() => {
      setDismissed(true)
    }, 650)
  }

  if (!isHomePage || dismissed) return null

  return (
    <aside
      className={`wa-promo-card ${visible ? 'is-visible' : ''}`}
      aria-label="Comunidad de WhatsApp Looserfit"
      aria-hidden={!visible}
    >
      <button
        type="button"
        className="wa-promo-card__close"
        onClick={handleClose}
        aria-label="Cerrar cartel de WhatsApp"
        title="Cerrar"
      >
        ×
      </button>

      <div className="wa-promo-card__header">
        <span className="wa-promo-card__badge">COMUNIDAD VIP</span>
        <h4 className="wa-promo-card__title">Sumate al grupo de WhatsApp</h4>
      </div>

      <p className="wa-promo-card__desc">
        Enterate antes que nadie: <strong>preventas</strong>, <strong>spoilers</strong> de próximos drops y <strong>encuestas</strong> exclusivas.
      </p>

      <div className="wa-promo-card__pills">
        <span>Preventas</span>
        <span>Spoilers</span>
        <span>Encuestas</span>
      </div>

      <a
        href={WHATSAPP_GROUP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="wa-promo-card__cta"
        onClick={() => {
          registrarEventoTrafico({
            type: 'whatsapp_click',
            path: location.pathname || '/'
          }).catch(() => null)
        }}
      >
        <svg
          className="wa-promo-card__wa-icon"
          viewBox="0 0 24 24"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12 0 2.126.556 4.124 1.535 5.862l-1.535 5.603 5.736-1.505c1.693.923 3.635 1.449 5.699 1.449 6.627 0 12-5.373 12-12 0-6.627-5.373-12-12-12z" />
        </svg>
        <span>Entrar al grupo ahora</span>
        <span className="wa-promo-card__cta-arrow">→</span>
      </a>
    </aside>
  )
}
