const { matchedData } = require('express-validator');
const { Ticket, Comment, User } = require('../models');
const { generateSuggestion, AiError } = require('../services/aiService');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

const USER_FIELDS = ['id', 'nombre', 'rol'];

// Control de propiedad: un cliente solo accede a sus tickets; agentes y admin a todos.
// Para el cliente ajeno se responde 404 (no se revela que el ticket existe).
const findAccessible = async (req, include = []) => {
  const ticket = await Ticket.findByPk(req.params.id, { include });
  if (!ticket || (req.user.rol === 'cliente' && ticket.creadorId !== req.user.id)) {
    throw new HttpError(404, 'Ticket no encontrado', 'NOT_FOUND');
  }
  return ticket;
};

const list = asyncHandler(async (req, res) => {
  const { estado, page = 1, limit = 20 } = matchedData(req, { locations: ['query'] });
  const where = {};
  if (req.user.rol === 'cliente') where.creadorId = req.user.id;
  if (estado) where.estado = estado;

  const { rows, count } = await Ticket.findAndCountAll({
    where,
    include: [{ model: User, as: 'creador', attributes: USER_FIELDS }],
    order: [['createdAt', 'DESC']],
    limit,
    offset: (page - 1) * limit,
  });
  res.json({ data: rows, page, limit, total: count });
});

const create = asyncHandler(async (req, res) => {
  const { asunto, descripcion } = matchedData(req, { locations: ['body'] });
  const ticket = await Ticket.create({ asunto, descripcion, creadorId: req.user.id });
  res.status(201).json({ ticket });
});

const getOne = asyncHandler(async (req, res) => {
  const ticket = await findAccessible(req, [
    { model: User, as: 'creador', attributes: USER_FIELDS },
    { model: User, as: 'agente', attributes: USER_FIELDS },
    { model: Comment, as: 'comentarios', include: [{ model: User, as: 'autor', attributes: USER_FIELDS }] },
  ]);
  res.json({ ticket });
});

const update = asyncHandler(async (req, res) => {
  const changes = matchedData(req, { locations: ['body'] });
  if (Object.keys(changes).length === 0) throw new HttpError(400, 'No hay campos válidos para actualizar', 'EMPTY_UPDATE');

  const ticket = await findAccessible(req);

  if (changes.agenteId) {
    const agente = await User.findByPk(changes.agenteId);
    if (!agente || agente.rol === 'cliente') throw new HttpError(400, 'agenteId debe ser un agente o administrador', 'INVALID_AGENT');
  }

  await ticket.update(changes);
  res.json({ ticket });
});

const addComment = asyncHandler(async (req, res) => {
  const { contenido } = matchedData(req, { locations: ['body'] });
  const ticket = await findAccessible(req);
  const comment = await Comment.create({ contenido, ticketId: ticket.id, autorId: req.user.id });
  res.status(201).json({ comment });
});

const aiSuggestion = asyncHandler(async (req, res) => {
  const ticket = await findAccessible(req);

  let suggestion;
  try {
    suggestion = await generateSuggestion({ asunto: ticket.asunto, descripcion: ticket.descripcion });
  } catch (err) {
    if (err instanceof AiError) {
      // Degradación controlada: el ticket queda intacto y el agente puede trabajar manualmente.
      throw new HttpError(502, 'El servicio de IA no está disponible o devolvió una respuesta inválida', 'AI_UNAVAILABLE');
    }
    throw err;
  }

  await ticket.update({
    categoria: suggestion.categoria,
    prioridad: suggestion.prioridad,
    resumenIA: suggestion.resumen,
    borradorIA: suggestion.borrador,
  });
  res.json({ sugerencia: suggestion, ticket });
});

module.exports = { list, create, getOne, update, addComment, aiSuggestion };
