const request = require('supertest');
const { createApp } = require('../src/app');
const { resetDb, createUser, loginAs, createTicket, auth } = require('./helpers');

const app = createApp();
let cliente; let otro; let agente; let admin; let tokens;

beforeEach(async () => {
  await resetDb();
  cliente = await createUser({ email: 'cliente@example.com' });
  otro = await createUser({ email: 'otro@example.com' });
  agente = await createUser({ email: 'agente@example.com', rol: 'agente' });
  admin = await createUser({ email: 'admin@example.com', rol: 'admin' });
  tokens = {
    cliente: await loginAs(app, 'cliente@example.com'),
    otro: await loginAs(app, 'otro@example.com'),
    agente: await loginAs(app, 'agente@example.com'),
    admin: await loginAs(app, 'admin@example.com'),
  };
});

describe('Autorización por rol y propiedad', () => {
  test('P5: un cliente no puede listar usuarios (403) y un admin sí (200)', async () => {
    expect((await request(app).get('/api/users').set(auth(tokens.cliente))).status).toBe(403);
    expect((await request(app).get('/api/users').set(auth(tokens.agente))).status).toBe(403);
    const ok = await request(app).get('/api/users').set(auth(tokens.admin));
    expect(ok.status).toBe(200);
    expect(JSON.stringify(ok.body)).not.toMatch(/passwordHash/);
  });

  test('P6: un cliente no puede ver ni comentar el ticket de otro cliente', async () => {
    const t = await createTicket(cliente.id);
    expect((await request(app).get(`/api/tickets/${t.id}`).set(auth(tokens.otro))).status).toBe(404);
    const c = await request(app).post(`/api/tickets/${t.id}/comments`).set(auth(tokens.otro)).send({ contenido: 'intruso' });
    expect(c.status).toBe(404);
    expect((await request(app).get(`/api/tickets/${t.id}`).set(auth(tokens.cliente))).status).toBe(200);
  });

  test('P6b: el listado de un cliente solo incluye sus tickets; el del agente, todos', async () => {
    await createTicket(cliente.id);
    await createTicket(otro.id);
    const propios = await request(app).get('/api/tickets').set(auth(tokens.cliente));
    expect(propios.body.total).toBe(1);
    const todos = await request(app).get('/api/tickets').set(auth(tokens.agente));
    expect(todos.body.total).toBe(2);
  });

  test('P7: el agente cambia estado y se asigna; el cliente no puede (403)', async () => {
    const t = await createTicket(cliente.id);
    const forbidden = await request(app).patch(`/api/tickets/${t.id}`).set(auth(tokens.cliente)).send({ estado: 'cerrado' });
    expect(forbidden.status).toBe(403);

    const ok = await request(app).patch(`/api/tickets/${t.id}`).set(auth(tokens.agente)).send({ estado: 'en_proceso', agenteId: agente.id });
    expect(ok.status).toBe(200);
    expect(ok.body.ticket.estado).toBe('en_proceso');
    expect(ok.body.ticket.agenteId).toBe(agente.id);
  });

  test('Un agente no puede crear tickets; no se puede asignar a un cliente como agente', async () => {
    const res = await request(app).post('/api/tickets').set(auth(tokens.agente)).send({ asunto: 'Asunto válido', descripcion: 'Descripción suficientemente larga.' });
    expect(res.status).toBe(403);

    const t = await createTicket(cliente.id);
    const bad = await request(app).patch(`/api/tickets/${t.id}`).set(auth(tokens.agente)).send({ agenteId: cliente.id });
    expect(bad.status).toBe(400);
  });

  test('El admin cambia roles, pero no el suyo propio', async () => {
    const ok = await request(app).patch(`/api/users/${cliente.id}/role`).set(auth(tokens.admin)).send({ rol: 'agente' });
    expect(ok.status).toBe(200);
    expect(ok.body.user.rol).toBe('agente');
    const self = await request(app).patch(`/api/users/${admin.id}/role`).set(auth(tokens.admin)).send({ rol: 'cliente' });
    expect(self.status).toBe(400);
    const invalid = await request(app).patch(`/api/users/${cliente.id}/role`).set(auth(tokens.admin)).send({ rol: 'superusuario' });
    expect(invalid.status).toBe(400);
  });
});
