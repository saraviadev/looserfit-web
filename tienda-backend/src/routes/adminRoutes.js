const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

// Permite previsualización local en localhost cuando se envía x-dev-preview: true
const protectOrLocalDev = (req, res, next) => {
    const isLocalHost = req.hostname === 'localhost' || req.hostname === '127.0.0.1';
    if (isLocalHost && req.headers['x-dev-preview'] === 'true' && process.env.NODE_ENV !== 'production') {
        return next();
    }
    return protect(req, res, () => adminOnly(req, res, next));
};

// --- ENVIAR NEWSLETTER ---
router.post('/newsletter', protect, adminOnly, adminController.enviarNewsletter);

// --- TRÁFICO Y ATRIBUCIÓN DE ANUNCIOS (META ADS / INSTAGRAM / DIRECTO) ---
router.post('/traffic/track', adminController.trackTraffic);
router.get('/traffic/stats', protectOrLocalDev, adminController.getTrafficStats);
router.delete('/traffic/clear', protectOrLocalDev, adminController.clearTrafficStats);

module.exports = router;
