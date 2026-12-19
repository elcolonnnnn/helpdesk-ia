const router = require('express').Router();
const controller = require('../controllers/ticketController');
const validate = require('../middlewares/validate');
const v = require('../validators');
const { authenticate, authorize } = require('../middlewares/auth');

module.exports = (limiters) => {
  router.use(authenticate);

  router.get('/', validate(v.listTickets), controller.list);
  router.post('/', authorize('cliente', 'admin'), validate(v.createTicket), controller.create);
  router.get('/:id', validate(v.id), controller.getOne);
  router.patch('/:id', authorize('agente', 'admin'), validate(v.updateTicket), controller.update);
  router.post('/:id/comments', validate(v.addComment), controller.addComment);
  router.post('/:id/ai-suggestion', authorize('agente', 'admin'), limiters.ai, validate(v.id), controller.aiSuggestion);

  return router;
};
