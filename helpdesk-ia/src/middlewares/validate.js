const { validationResult } = require('express-validator');
const HttpError = require('../utils/HttpError');

// Recibe una lista de reglas de express-validator y responde 400 si alguna falla.
const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const err = new HttpError(400, 'Datos inválidos', 'VALIDATION_ERROR');
    err.details = result.array().map((e) => ({ campo: e.path, mensaje: e.msg }));
    return next(err);
  },
];

module.exports = validate;
