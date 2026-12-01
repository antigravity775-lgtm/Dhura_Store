const express = require('express');
const router = express.Router();
const asyncHandler = require('../middleware/asyncHandler');
const { validate } = require('../middleware/validateMiddleware');
const { appVersionCheckQuerySchema } = require('../validations/appVersionValidation');
const appVersionController = require('../controllers/appVersionController');

/**
 * Public mobile version check.
 * GET /api/app/version?platform=android&version=1.0.5
 */
router.get(
  '/version',
  validate(appVersionCheckQuerySchema, 'query'),
  asyncHandler(appVersionController.check.bind(appVersionController)),
);

module.exports = router;
