const adminService = require('../services/adminService');
const TrafficEvent = require('../models/TrafficEvent');

const enviarNewsletter = async (req, res) => {
    try {
        const { asunto, contenido } = req.body;
        if (!asunto || !contenido) return res.status(400).json({ error: 'Asunto y contenido son obligatorios' });
        
        const result = await adminService.enviarNewsletter(asunto, contenido);
        res.json(result);
    } catch (_e) {
        res.status(500).json({ error: 'Error al enviar la noticia. Verifica las credenciales de Gmail.' });
    }
};

const trackTraffic = async (req, res) => {
    try {
        const {
            type = 'visit',
            source = 'direct',
            device = 'mobile',
            path = '/',
            utmSource = null,
            utmMedium = null,
            utmCampaign = null,
            hasFbclid = false,
            referrer = null,
            brand = 'fit'
        } = req.body || {};

        const validTypes = ['visit', 'whatsapp_click'];
        const validSources = ['meta_ads', 'instagram', 'direct'];
        const validDevices = ['mobile', 'desktop'];

        const event = await TrafficEvent.create({
            type: validTypes.includes(type) ? type : 'visit',
            source: validSources.includes(source) ? source : 'direct',
            device: validDevices.includes(device) ? device : 'mobile',
            path: String(path || '/').slice(0, 160),
            utmSource: utmSource ? String(utmSource).slice(0, 80) : null,
            utmMedium: utmMedium ? String(utmMedium).slice(0, 80) : null,
            utmCampaign: utmCampaign ? String(utmCampaign).slice(0, 120) : null,
            hasFbclid: Boolean(hasFbclid),
            referrer: referrer ? String(referrer).slice(0, 200) : null,
            brand: String(brand || 'fit').slice(0, 20)
        });

        res.status(201).json({ ok: true, id: event._id });
    } catch (error) {
        res.status(500).json({ error: 'Error al registrar evento de tráfico', detalle: error.message });
    }
};

async function computeBucketCounts(sinceDate = null, brand = null) {
    const match = {};
    if (sinceDate) {
        match.createdAt = { $gte: sinceDate };
    }
    if (brand) {
        match.brand = brand;
    }

    const rows = await TrafficEvent.aggregate([
        { $match: match },
        {
            $group: {
                _id: { type: '$type', source: '$source' },
                count: { $sum: 1 }
            }
        }
    ]);

    let totalVisits = 0;
    let metaAdsVisits = 0;
    let instagramVisits = 0;
    let directVisits = 0;
    let whatsappClicks = 0;

    for (const r of rows) {
        if (r._id.type === 'whatsapp_click') {
            whatsappClicks += r.count;
        } else {
            totalVisits += r.count;
            if (r._id.source === 'meta_ads') metaAdsVisits += r.count;
            else if (r._id.source === 'instagram') instagramVisits += r.count;
            else directVisits += r.count;
        }
    }

    return {
        totalVisits,
        metaAdsVisits,
        instagramVisits,
        directVisits,
        whatsappClicks
    };
}

const getTrafficStats = async (req, res) => {
    try {
        const brand = req.query.brand || null;
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const start7d = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        const start30d = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

        const [today, last7d, last30d, all, recentVisits] = await Promise.all([
            computeBucketCounts(startOfToday, brand),
            computeBucketCounts(start7d, brand),
            computeBucketCounts(start30d, brand),
            computeBucketCounts(null, brand),
            TrafficEvent.find(brand ? { type: 'visit', brand } : { type: 'visit' })
                .sort({ createdAt: -1 })
                .limit(12)
                .lean()
        ]);

        res.json({
            summary: { today, last7d, last30d, all },
            recentVisits
        });
    } catch (error) {
        res.status(500).json({ error: 'Error al obtener estadísticas de tráfico', detalle: error.message });
    }
};

const clearTrafficStats = async (req, res) => {
    try {
        const brand = req.query.brand || null;
        await TrafficEvent.deleteMany(brand ? { brand } : {});
        res.json({ ok: true, mensaje: 'Contador de visitas reiniciado' });
    } catch (error) {
        res.status(500).json({ error: 'Error al reiniciar estadísticas', detalle: error.message });
    }
};

module.exports = {
    enviarNewsletter,
    trackTraffic,
    getTrafficStats,
    clearTrafficStats
};
