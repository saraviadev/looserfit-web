import { Link } from 'react-router-dom'
import { useBrand } from '../../context/BrandContext'
import './NotFound.css'

export default function NotFound() {
  const { brand } = useBrand()
  const basePath = brand?.slug === 'sport' ? '/sport' : ''
  return (
    <div className="notfound-page">
      <div className="container">
        <div className="notfound-card">
          <h1>404</h1>
          <p>La pagina que buscaste no existe.</p>
          <Link to={basePath || '/'} className="btn">Volver al inicio</Link>
        </div>
      </div>
    </div>
  )
}
