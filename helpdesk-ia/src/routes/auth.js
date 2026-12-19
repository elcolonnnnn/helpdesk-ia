const router = require('express').Router();
const controller = require('../controllers/authController');
const validate = require('../middlewares/validate');
const v = require('../validators');
const { authenticate } = require('../middlewares/auth');

module.exports = (limiters) => {
  router.post('/register', validate(v.register), controller.register);
  router.post('/login', limiters.login, validate(v.login), controller.login);
  router.get('/me', authenticate, controller.me);
  return router;
};
