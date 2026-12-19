const router = require('express').Router();
const controller = require('../controllers/userController');
const validate = require('../middlewares/validate');
const v = require('../validators');
const { authenticate, authorize } = require('../middlewares/auth');

router.use(authenticate, authorize('admin'));
router.get('/', controller.list);
router.patch('/:id/role', validate(v.updateRole), controller.updateRole);

module.exports = router;
