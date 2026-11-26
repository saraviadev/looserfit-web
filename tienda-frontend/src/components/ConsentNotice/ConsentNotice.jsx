import { useState } from 'react'
import { useLocation } from 'react-router-dom'
import { getCookieConsent, setCookieConsent, initMetaPixel, trackPageView } from '../../utils/pixel'
import './ConsentNotice.css'

export default function ConsentNotice() {
  const location = useLocation()
  const [consent, setConsent] = useState(() => getCookieConsent())

  // No mostrar en el panel administrativo
  if (location.pathname.startsWith('/admin') || consent) {
    return null
  }

  const handleAccept = () => {
    setCookieConsent('accepted')
    setConsent('accepted')
    initMetaPixel()
    trackPageView()
  }

  const handleReject = () => {
    setCookieConsent('rejected')
    setConsent('rejected')
  }

  return (
    <aside className="lf-privacy-notice" role="dialog" aria-label="Preferencias de cookies">
      <div className="lf-privacy-notice__content">
        <div className="lf-privacy-notice__text">
          <span className="lf-privacy-notice__tag">Privacidad y Cookies</span>
          <p>
            Usamos cookies propias esenciales y cookies de medición publicitaria (Meta Pixel) para analizar visitas y mejorar tu experiencia. Podés aceptarlas o continuar solo con las esenciales.
          </p>
        </div>
        <div className="lf-privacy-notice__actions">
          <button type="button" className="lf-privacy-notice__btn lf-privacy-notice__btn--secondary" onClick={handleReject}>
            Solo esenciales
          </button>
          <button type="button" className="lf-privacy-notice__btn lf-privacy-notice__btn--primary" onClick={handleAccept}>
            Aceptar cookies
          </button>
        </div>
      </div>
    </aside>
  )
}
