const request = require('supertest');
const bcrypt = require('bcryptjs');
const { sequelize, User, Ticket } = require('../src/models');

const PASSWORD = 'Password123';

const resetDb = () => sequelize.sync({ force: true });

const createUser = async ({ email, rol = 'cliente', nombre = 'Usuario Prueba' }) =>
  User.create({ nombre, email, rol, passwordHash: await bcrypt.hash(PASSWORD, 4) });

const loginAs = async (app, email) => {
  const res = await request(app).post('/api/auth/login').send({ email, password: PASSWORD });
  return res.body.token;
};

const createTicket = (creadorId, overrides = {}) =>
  Ticket.create({ asunto: 'No puedo iniciar sesión', descripcion: 'Me aparece un error al entrar a mi cuenta.', creadorId, ...overrides });

const auth = (token) => ({ Authorization: `Bearer ${token}` });

module.exports = { PASSWORD, resetDb, createUser, loginAs, createTicket, auth, sequelize };
