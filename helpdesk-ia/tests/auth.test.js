const request = require('supertest');
const { createApp } = require('../src/app');
const { User } = require('../src/models');
const { resetDb, createUser, PASSWORD } = require('./helpers');

const app = createApp();
beforeEach(resetDb);

describe('Autenticación', () => {
  test('P1: registro válido devuelve 201 y no expone el hash', async () => {
    const res = await request(app).post('/api/auth/register').send({ nombre: 'Ana Pérez', email: 'ana@example.com', password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('ana@example.com');
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toMatch(/\$2[aby]\$/);
  });

  test('P1b: la contraseña se guarda con hash bcrypt, no en texto plano', async () => {
    await request(app).post('/api/auth/register').send({ nombre: 'Ana Pérez', email: 'ana@example.com', password: PASSWORD });
    const user = await User.findOne({ where: { email: 'ana@example.com' } });
    expect(user.passwordHash).not.toBe(PASSWORD);
    expect(user.passwordHash).toMatch(/^\$2[aby]\$/);
  });

  test('P2: login correcto devuelve 200 y un JWT', async () => {
    await createUser({ email: 'ana@example.com' });
    const res = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token.split('.')).toHaveLength(3);
  });

  test('P3: contraseña incorrecta y usuario inexistente dan el mismo 401 genérico', async () => {
    await createUser({ email: 'ana@example.com' });
    const bad = await request(app).post('/api/auth/login').send({ email: 'ana@example.com', password: 'incorrecta1' });
    const none = await request(app).post('/api/auth/login').send({ email: 'nadie@example.com', password: 'incorrecta1' });
    expect(bad.status).toBe(401);
    expect(none.status).toBe(401);
    expect(bad.body.error.message).toBe(none.body.error.message);
  });

  test('P4: acceso sin token o con token manipulado devuelve 401', async () => {
    expect((await request(app).get('/api/tickets')).status).toBe(401);
    const res = await request(app).get('/api/tickets').set('Authorization', 'Bearer abc.def.ghi');
    expect(res.status).toBe(401);
  });

  test('P11: enviar rol=admin al registrarse se ignora (asignación masiva)', async () => {
    const res = await request(app).post('/api/auth/register').send({ nombre: 'Mala Idea', email: 'mala@example.com', password: PASSWORD, rol: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.rol).toBe('cliente');
  });

  test('Validación: correo inválido, contraseña corta y correo duplicado', async () => {
    const bad = await request(app).post('/api/auth/register').send({ nombre: 'A', email: 'no-es-correo', password: '123' });
    expect(bad.status).toBe(400);
    expect(bad.body.error.details.length).toBeGreaterThanOrEqual(3);

    await createUser({ email: 'ana@example.com' });
    const dup = await request(app).post('/api/auth/register').send({ nombre: 'Ana Pérez', email: 'ana@example.com', password: PASSWORD });
    expect(dup.status).toBe(409);
  });

  test('P12: payload de inyección SQL en login devuelve 401 sin error SQL', async () => {
    await createUser({ email: 'ana@example.com' });
    const res = await request(app).post('/api/auth/login').send({ email: "' OR 1=1 --", password: "' OR '1'='1" });
    expect(res.status).toBe(401);
    expect(JSON.stringify(res.body)).not.toMatch(/sql|sequelize|syntax/i);
  });

  test('P14: exceso de intentos de login devuelve 429', async () => {
    const limited = createApp({ loginMax: 3 });
    let last;
    for (let i = 0; i < 4; i += 1) {
      last = await request(limited).post('/api/auth/login').send({ email: 'x@example.com', password: 'incorrecta1' });
    }
    expect(last.status).toBe(429);
  });

  test('Seguridad: cabeceras de helmet presentes y JSON mal formado da 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{mal');
    expect(res.status).toBe(400);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toBeDefined();
    expect(res.headers['x-powered-by']).toBeUndefined();
  });
});
