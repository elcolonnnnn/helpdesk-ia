const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { User } = require('../models');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

// Autenticación: exige "Authorization: Bearer <JWT>" y carga el usuario desde la base de datos.
const authenticate = asyncHandler(async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || '').split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, 'No autenticado', 'UNAUTHENTICATED');

  let payload;
  try {
    // Se fija el algoritmo para evitar ataques de confusión de algoritmo (alg: none).
    payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Token inválido o expirado', 'INVALID_TOKEN');
  }

  const user = await User.findByPk(payload.sub);
  if (!user) throw new HttpError(401, 'Token inválido o expirado', 'INVALID_TOKEN');

  req.user = user;
  next();
});

// Autorización por rol (RBAC)
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.rol)) {
    return next(new HttpError(403, 'No tienes permisos para esta acción', 'FORBIDDEN'));
  }
  return next();
};

module.exports = { authenticate, authorize };
