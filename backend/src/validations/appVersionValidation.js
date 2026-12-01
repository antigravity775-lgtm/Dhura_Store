const Joi = require('joi');

const platformEnum = Joi.string().valid('android', 'ios').required();

const versionString = Joi.string()
  .trim()
  .min(1)
  .max(32)
  .required()
  .messages({
    'any.required': 'version is required',
    'string.empty': 'version is required',
  });

/** GET /api/app/version query */
const appVersionCheckQuerySchema = Joi.object({
  platform: platformEnum,
  version: versionString,
});

/** GET /api/admin/app-version query (optional platform filter) */
const adminAppVersionQuerySchema = Joi.object({
  platform: Joi.string().valid('android', 'ios').optional(),
});

/** PUT /api/admin/app-version body */
const adminAppVersionUpsertSchema = Joi.object({
  platform: platformEnum,
  latestVersion: versionString,
  minimumVersion: versionString,
  forceUpdate: Joi.boolean().optional().default(false),
  storeUrl: Joi.string().uri({ allowRelative: false }).allow('', null).optional(),
  releaseNotes: Joi.string().max(4000).allow('', null).optional(),
  enabled: Joi.boolean().optional().default(true),
}).required();

module.exports = {
  appVersionCheckQuerySchema,
  adminAppVersionQuerySchema,
  adminAppVersionUpsertSchema,
};
