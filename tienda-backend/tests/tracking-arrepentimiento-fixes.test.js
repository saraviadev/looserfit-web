'use strict';

require('./setup');

const request = require('supertest');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const app = require('../index');
const Brand = require('../src/models/Brand');
const Order = require('../src/models/Order');
const Arrepentimiento = require('../src/models/Arrepentimiento');
const emailConfig = require('../src/config/email');

function makeAdminToken() {
    return jwt.sign(
        { id: new mongoose.Types.ObjectId().toString(), isAdmin: true, email: 'admin@looserfit.com' },
        process.env.JWT_SECRET || 'test-secret',
        { expiresIn: '1h' }
    );
}

describe('Tracking + Arrepentimiento + Email Fallback Fixes', () => {
    let adminToken;
    let brandFit;
    let brandSport;

    beforeEach(async () => {
        adminToken = makeAdminToken();
        brandFit = await Brand.findOneAndUpdate(
            { slug: 'fit' },
            { name: 'Looser Fit', slug: 'fit', enabled: true },
            { upsert: true, returnDocument: 'after' }
        );
        brandSport = await Brand.findOneAndUpdate(
            { slug: 'sport' },
            { name: 'Looser Sport', slug: 'sport', enabled: true },
            { upsert: true, returnDocument: 'after' }
        );
        jest.restoreAllMocks();
        if (jest.isMockFunction(emailConfig.transporter.sendMail)) {
            emailConfig.transporter.sendMail.mockClear();
        }
    });

    afterEach(() => {
        process.env.NODE_ENV = 'test';
        jest.restoreAllMocks();
        if (jest.isMockFunction(emailConfig.transporter.sendMail)) {
            emailConfig.transporter.sendMail.mockClear();
        }
    });

    describe('PATCH /api/orders/:id/tracking', () => {
        async function createSampleOrder(estado = 'Pagado') {
            return await Order.create({
                brand: brandFit._id,
                orderNumber: `#${Math.floor(1000 + Math.random() * 9000)}`,
                trackingToken: `tok-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                productos: [{ nombre: 'Remera Test', cantidad: 1, precio: 25000, talle: 'L' }],
                total: 32500,
                shippingCost: 7500,
                tipoEnvio: 'domicilio',
                estado,
                datosEnvio: {
                    nombreCompleto: 'Cliente Prueba',
                    provincia: 'Buenos Aires',
                    localidad: 'Palermo',
                    email: 'cliente@test.com',
                    telefono: '1155556666',
                    calleNumero: 'Av Santa Fe 1234',
                    codigoPostal: '1425'
                }
            });
        }

        test('rechaza trackingNumber vacío o solo espacios con HTTP 400', async () => {
            const order = await createSampleOrder('Pagado');

            const res = await request(app)
                .patch(`/api/orders/${order._id}/tracking`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ trackingNumber: '   ' });

            expect(res.status).toBe(400);
            expect(res.body.mensaje).toMatch(/obligatorio/i);
        });

        test('limpia espacios, pasa de Pagado a Enviado y retorna emailSent: true cuando el mail sale ok', async () => {
            const order = await createSampleOrder('Pagado');
            const prevProvider = process.env.EMAIL_PROVIDER;
            process.env.EMAIL_PROVIDER = 'gmail';
            const sendSpy = jest.spyOn(emailConfig.transporter, 'sendMail').mockResolvedValueOnce({ messageId: 'ok-1' });

            const res = await request(app)
                .patch(`/api/orders/${order._id}/tracking`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ trackingNumber: '  00012657961A3P016E31201  ' });

            if (prevProvider === undefined) delete process.env.EMAIL_PROVIDER;
            else process.env.EMAIL_PROVIDER = prevProvider;

            expect(res.status).toBe(200);
            expect(res.body.emailSent).toBe(true);
            expect(res.body.pedido.trackingNumber).toBe('00012657961A3P016E31201');
            expect(res.body.pedido.estado).toBe('Enviado');
            expect(sendSpy).toHaveBeenCalledTimes(1);
            expect(sendSpy.mock.calls[0][0].to).toBe('cliente@test.com');
            expect(sendSpy.mock.calls[0][0].subject).toContain('00012657961A3P016E31201');
        });

        test('actualiza tracking y retorna emailSent: false (sin ocultar fallo) cuando falla el envío', async () => {
            const order = await createSampleOrder('Empaquetado');
            const prevProvider = process.env.EMAIL_PROVIDER;
            process.env.EMAIL_PROVIDER = 'gmail';
            jest.spyOn(emailConfig.transporter, 'sendMail').mockRejectedValueOnce(new Error('SMTP connection timeout'));

            const res = await request(app)
                .patch(`/api/orders/${order._id}/tracking`)
                .set('Authorization', `Bearer ${adminToken}`)
                .send({ trackingNumber: '00012657966GEML0X30E701' });

            if (prevProvider === undefined) delete process.env.EMAIL_PROVIDER;
            else process.env.EMAIL_PROVIDER = prevProvider;

            expect(res.status).toBe(200);
            expect(res.body.emailSent).toBe(false);
            expect(res.body.mensaje).toMatch(/no se pudo enviar/i);
            expect(res.body.pedido.trackingNumber).toBe('00012657966GEML0X30E701');
            expect(res.body.pedido.estado).toBe('Enviado');
        });
    });

    describe('GET /api/arrepentimientos/all filtro multi-marca por slug y ObjectId', () => {
        test('filtra correctamente por ?brand=fit, ?brand=sport y por ObjectId sin CastError', async () => {
            await Arrepentimiento.create({
                requestNumber: 'ARR-2026-90001',
                customerName: 'Ana Fit',
                customerEmail: 'ana@fit.com',
                brand: brandFit._id,
                brandSlug: 'fit',
                status: 'Recibido'
            });
            await Arrepentimiento.create({
                requestNumber: 'ARR-2026-90002',
                customerName: 'Luis Sport',
                customerEmail: 'luis@sport.com',
                brand: brandSport._id,
                brandSlug: 'sport',
                status: 'Recibido'
            });

            const resFit = await request(app)
                .get('/api/arrepentimientos/all?brand=fit')
                .set('Authorization', `Bearer ${adminToken}`);
            expect(resFit.status).toBe(200);
            expect(Array.isArray(resFit.body)).toBe(true);
            expect(resFit.body).toHaveLength(1);
            expect(resFit.body[0].customerName).toBe('Ana Fit');

            const resSport = await request(app)
                .get('/api/arrepentimientos/all?brand=sport')
                .set('Authorization', `Bearer ${adminToken}`);
            expect(resSport.status).toBe(200);
            expect(resSport.body).toHaveLength(1);
            expect(resSport.body[0].customerName).toBe('Luis Sport');

            const resById = await request(app)
                .get(`/api/arrepentimientos/all?brand=${brandFit._id}`)
                .set('Authorization', `Bearer ${adminToken}`);
            expect(resById.status).toBe(200);
            expect(resById.body).toHaveLength(1);
            expect(resById.body[0].requestNumber).toBe('ARR-2026-90001');
        });
    });

    describe('sendEmail fallback entre proveedores', () => {
        test('cuando Resend falla fuera de entorno test y hay EMAIL_PASS, hace fallback automático a SMTP', async () => {
            const origNodeEnv = process.env.NODE_ENV;
            const origResendKey = process.env.RESEND_API_KEY;
            const origProvider = process.env.EMAIL_PROVIDER;
            const origPass = process.env.EMAIL_PASS;

            try {
                process.env.NODE_ENV = 'production';
                process.env.RESEND_API_KEY = 're_test_dummy';
                process.env.EMAIL_PROVIDER = 'resend';
                process.env.EMAIL_PASS = 'dummy-app-pass';

                const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValueOnce({
                    ok: false,
                    status: 403,
                    text: async () => 'You can only send testing emails to your own email address'
                });
                const smtpMock = jest.spyOn(emailConfig.transporter, 'sendMail');
                smtpMock.mockClear();
                smtpMock.mockResolvedValueOnce({
                    messageId: 'fallback-smtp-id'
                });

                const res = await emailConfig.sendEmail({
                    to: 'cliente@test.com',
                    subject: 'Test fallback',
                    html: '<p>Hola</p>'
                });

                expect(fetchMock).toHaveBeenCalledTimes(1);
                expect(smtpMock).toHaveBeenCalledTimes(1);
                expect(res.provider).toBe('smtp');
                expect(res.messageId).toBe('fallback-smtp-id');
            } finally {
                process.env.NODE_ENV = origNodeEnv;
                if (origResendKey === undefined) delete process.env.RESEND_API_KEY;
                else process.env.RESEND_API_KEY = origResendKey;
                if (origProvider === undefined) delete process.env.EMAIL_PROVIDER;
                else process.env.EMAIL_PROVIDER = origProvider;
                if (origPass === undefined) delete process.env.EMAIL_PASS;
                else process.env.EMAIL_PASS = origPass;
            }
        });
    });
});
