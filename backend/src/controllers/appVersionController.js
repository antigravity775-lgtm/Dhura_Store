const appVersionService = require('../services/appVersionService');

class AppVersionController {
  /**
   * GET /api/app/version?platform=android&version=1.0.5
   * Public — mobile update policy check.
   */
  async check(req, res) {
    const { platform, version } = req.query;
    const data = await appVersionService.evaluate(platform, version);
    res.set('Cache-Control', 'public, max-age=60');
    res.json({ success: true, data });
  }

  /**
   * GET /api/admin/app-version
   */
  async list(req, res) {
    const rows = await appVersionService.listForAdmin(req.query?.platform);
    res.json({ success: true, data: rows });
  }

  /**
   * PUT /api/admin/app-version
   */
  async upsert(req, res) {
    const row = await appVersionService.upsertForAdmin(req.body);
    res.json({ success: true, data: row });
  }
}

module.exports = new AppVersionController();
