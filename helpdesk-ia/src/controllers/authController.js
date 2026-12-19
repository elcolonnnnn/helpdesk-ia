const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { matchedData } = require('express-validator');
const env = require('../config/env');
const { User } = require('../models');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Hash falso para comparar siempre, aunque el usuario no exista (evita revelar correos por tiempos de respuesta).
const DUMMY_HASH = bcrypt.hashSync('dummy-password-for-timing', 10);

const signToken = (user) =>
  jwt.sign({ sub: user.id, rol: user.rol }, env.jwtSecret, { algorithm: 'HS256', expiresIn: env.jwtExpiresIn });

const register = asyncHandler(async (req, res) => {
  // matchedData devuelve SOLO los campos validados: un "rol" enviado por el cliente se ignora (anti asignación masiva).
  const { nombre, email, password } = matchedData(req, { locations: ['body'] });

  if (await User.findOne({ where: { email } })) {
    throw new HttpError(409, 'El correo ya está registrado', 'EMAIL_TAKEN');
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptCost);
  const user = await User.create({ nombre, email, passwordHash, rol: 'cliente' });
  res.status(201).json({ user });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = matchedData(req, { locations: ['body'] });
  const user = await User.findOne({ where: { email } });

  const ok = await bcrypt.compare(password, user ? user.passwordHash : DUMMY_HASH);
  if (!user || !ok) throw new HttpError(401, 'Credenciales inválidas', 'INVALID_CREDENTIALS');

  res.json({ token: signToken(user), user });
});

const me = (req, res) => res.json({ user: req.user });

module.exports = { register, login, me };
