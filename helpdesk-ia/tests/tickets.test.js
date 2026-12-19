const request = require('supertest');
const { createApp } = require('../src/app');
const { Ticket } = require('../src/models');
const { resetDb, createUser, loginAs, auth } = require('./helpers');

const app = createApp();
let token;

beforeEach(async () => {
  await resetDb();
  await createUser({ email: 'cliente@example.com' });
  token = await loginAs(app, 'cliente@example.com');
});

const valid = { asunto: 'No puedo iniciar sesión', descripcion: 'Me aparece un error al entrar a mi cuenta.' };

describe('API REST de tickets', () => {
  test('P8: crear ticket válido devuelve 201 con estado "abierto"', async () => {
    const res = await request(app).post('/api/tickets').set(auth(token)).send(valid);
    expect(res.status).toBe(201);
    expect(res.body.ticket.estado).toBe('abierto');
    expect(res.body.ticket.prioridad).toBe('media');
  });

  test('P9: ticket inexistente devuelve 404; id inválido devuelve 400', async () => {
    expect((await request(app).get('/api/tickets/9999').set(auth(token))).status).toBe(404);
    expect((await request(app).get('/api/tickets/abc').set(auth(token))).status).toBe(400);
  });

  test('P10: asunto vacío, corto o demasiado largo devuelve 400 con detalle', async () => {
    for (const asunto of ['', 'abc', 'x'.repeat(121)]) {
      const res = await request(app).post('/api/tickets').set(auth(token)).send({ ...valid, asunto });
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details[0].campo).toBe('asunto');
    }
  });

  test('P10b: el cliente no puede fijar estado, prioridad ni creador al crear el ticket', async () => {
    const res = await request(app).post('/api/tickets').set(auth(token)).send({ ...valid, estado: 'cerrado', prioridad: 'urgente', creadorId: 999 });
    expect(res.status).toBe(201);
    expect(res.body.ticket.estado).toBe('abierto');
    expect(res.body.ticket.prioridad).toBe('media');
    expect(res.body.ticket.creadorId).not.toBe(999);
  });

  test('P13: el HTML/JS en la descripción se almacena escapado (XSS)', async () => {
    const res = await request(app).post('/api/tickets').set(auth(token)).send({ asunto: 'Prueba XSS aquí', descripcion: '<script>alert(1)</script> texto largo' });
    expect(res.status).toBe(201);
    const stored = await Ticket.findByPk(res.body.ticket.id);
    expect(stored.descripcion).not.toContain('<script>');
    expect(stored.descripcion).toContain('&lt;script&gt;');
  });

  test('Comentarios y filtro de listado por estado', async () => {
    const t = await request(app).post('/api/tickets').set(auth(token)).send(valid);
    const c = await request(app).post(`/api/tickets/${t.body.ticket.id}/comments`).set(auth(token)).send({ contenido: 'Sigo con el problema' });
    expect(c.status).toBe(201);

    const detail = await request(app).get(`/api/tickets/${t.body.ticket.id}`).set(auth(token));
    expect(detail.body.ticket.comentarios).toHaveLength(1);

    expect((await request(app).get('/api/tickets?estado=abierto').set(auth(token))).body.total).toBe(1);
    expect((await request(app).get('/api/tickets?estado=cerrado').set(auth(token))).body.total).toBe(0);
    expect((await request(app).get('/api/tickets?estado=otro').set(auth(token))).status).toBe(400);
  });

  test('Ruta inexistente devuelve 404 con formato uniforme', async () => {
    const res = await request(app).get('/api/no-existe');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
});
