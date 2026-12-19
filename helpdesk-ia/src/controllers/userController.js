const { matchedData } = require('express-validator');
const { User } = require('../models');
const HttpError = require('../utils/HttpError');
const asyncHandler = require('../utils/asyncHandler');

const list = asyncHandler(async (req, res) => {
  const users = await User.findAll({ order: [['id', 'ASC']] });
  res.json({ data: users });
});

const updateRole = asyncHandler(async (req, res) => {
  const { id, rol } = matchedData(req, { locations: ['params', 'body'] });
  if (id === req.user.id) throw new HttpError(400, 'No puedes cambiar tu propio rol', 'SELF_ROLE_CHANGE');

  const user = await User.findByPk(id);
  if (!user) throw new HttpError(404, 'Usuario no encontrado', 'NOT_FOUND');

  await user.update({ rol });
  res.json({ user });
});

module.exports = { list, updateRole };
