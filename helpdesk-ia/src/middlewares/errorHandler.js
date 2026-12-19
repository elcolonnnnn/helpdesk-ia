const env = require('../config/env');
const HttpError = require('../utils/HttpError');

const notFound = (req, res, next) => next(new HttpError(404, 'Recurso no encontrado', 'NOT_FOUND'));

// Formato uniforme { error: { code, message } } y sin trazas internas.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Error interno del servidor';

  if (err instanceof HttpError) {
    ({ status, code, message } = err);
  } else if (err.type === 'entity.parse.failed') {
    status = 400; code = 'BAD_JSON'; message = 'JSON mal formado';
  } else if (err.type === 'entity.too.large') {
    status = 413; code = 'PAYLOAD_TOO_LARGE'; message = 'Solicitud demasiado grande';
  } else if (err.name === 'SequelizeUniqueConstraintError') {
    status = 409; code = 'CONFLICT'; message = 'El recurso ya existe';
  } else if (env.nodeEnv !== 'test') {
    console.error(err); // el detalle queda en el log del servidor, no en la respuesta
  }

  const body = { error: { code, message } };
  if (err.details) body.error.details = err.details;
  res.status(status).json(body);
};

module.exports = { notFound, errorHandler };
