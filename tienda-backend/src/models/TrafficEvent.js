const mongoose = require('mongoose');

const trafficEventSchema = new mongoose.Schema({
    type: {
        type: String,
        enum: ['visit', 'whatsapp_click'],
        default: 'visit',
        index: true
    },
    source: {
        type: String,
        enum: ['meta_ads', 'instagram', 'direct'],
        default: 'direct',
        index: true
    },
    device: {
        type: String,
        enum: ['mobile', 'desktop'],
        default: 'mobile'
    },
    path: {
        type: String,
        default: '/'
    },
    utmSource: {
        type: String,
        default: null
    },
    utmMedium: {
        type: String,
        default: null
    },
    utmCampaign: {
        type: String,
        default: null
    },
    hasFbclid: {
        type: Boolean,
        default: false
    },
    referrer: {
        type: String,
        default: null
    },
    brand: {
        type: String,
        default: 'fit'
    }
}, { timestamps: true });

// Índice TTL de 90 días para mantener la colección liviana automáticamente
trafficEventSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

module.exports = mongoose.models.TrafficEvent || mongoose.model('TrafficEvent', trafficEventSchema);

