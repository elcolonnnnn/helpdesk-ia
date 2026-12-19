const sequelize = require('../config/database');
const defineUser = require('./User');
const defineTicket = require('./Ticket');
const defineComment = require('./Comment');

const User = defineUser(sequelize);
const Ticket = defineTicket(sequelize);
const Comment = defineComment(sequelize);

// Relaciones
User.hasMany(Ticket, { as: 'tickets', foreignKey: 'creadorId' });
Ticket.belongsTo(User, { as: 'creador', foreignKey: { name: 'creadorId', allowNull: false } });
Ticket.belongsTo(User, { as: 'agente', foreignKey: 'agenteId' });
Ticket.hasMany(Comment, { as: 'comentarios', foreignKey: 'ticketId', onDelete: 'CASCADE' });
Comment.belongsTo(Ticket, { foreignKey: { name: 'ticketId', allowNull: false } });
Comment.belongsTo(User, { as: 'autor', foreignKey: { name: 'autorId', allowNull: false } });

module.exports = { sequelize, User, Ticket, Comment };
