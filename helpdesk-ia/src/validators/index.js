const { body, param, query } = require('express-validator');
const { ROLES, ESTADOS, PRIORIDADES, CATEGORIAS } = require('../constants');

const id = param('id').isInt({ min: 1 }).withMessage('id inválido').toInt();

// .escape() convierte < > & " ' en entidades HTML: defensa en profundidad contra XSS almacenado.
const register = [
  body('nombre').isString().trim().isLength({ min: 2, max: 100 }).withMessage('nombre: entre 2 y 100 caracteres').escape(),
  body('email').isString().trim().isEmail().withMessage('email inválido').isLength({ max: 254 }).toLowerCase(),
  body('password').isString().isLength({ min: 8, max: 72 }).withMessage('password: entre 8 y 72 caracteres'),
];

// En el login no se valida el formato del correo: cualquier dato incorrecto produce el mismo 401 genérico.
const login = [
  body('email').isString().trim().notEmpty().isLength({ max: 254 }).toLowerCase(),
  body('password').isString().notEmpty().isLength({ max: 128 }),
];

const listTickets = [
  query('estado').optional().isIn(ESTADOS).withMessage('estado no permitido'),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const createTicket = [
  body('asunto').isString().trim().isLength({ min: 5, max: 120 }).withMessage('asunto: entre 5 y 120 caracteres').escape(),
  body('descripcion').isString().trim().isLength({ min: 10, max: 4000 }).withMessage('descripcion: entre 10 y 4000 caracteres').escape(),
];

const updateTicket = [
  id,
  body('estado').optional().isIn(ESTADOS).withMessage('estado no permitido'),
  body('prioridad').optional().isIn(PRIORIDADES).withMessage('prioridad no permitida'),
  body('categoria').optional().isIn(CATEGORIAS).withMessage('categoria no permitida'),
  body('agenteId').optional().isInt({ min: 1 }).withMessage('agenteId inválido').toInt(),
];

const addComment = [
  id,
  body('contenido').isString().trim().isLength({ min: 1, max: 2000 }).withMessage('contenido: entre 1 y 2000 caracteres').escape(),
];

const updateRole = [id, body('rol').isIn(ROLES).withMessage('rol no permitido')];

module.exports = { id: [id], register, login, listTickets, createTicket, updateTicket, addComment, updateRole };
