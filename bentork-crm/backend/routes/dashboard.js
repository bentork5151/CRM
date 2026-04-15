'use strict';
const express  = require('express');
const { fn, col, literal } = require('sequelize');
const { Lead, Campaign, CampaignLog, ContactBatch } = require('../config/models');
const { asyncWrap } = require('../middleware/errors');

const router = express.Router();

/* ── GET /api/dashboard/stats ─────────────────────────────── */
router.get('/stats', asyncWrap(async (req, res) => {
  const [
    totalLeads,
    validLeads,
    totalBatches,
    totalCampaigns,
    smsSent,
    emailSent,
    failed,
    recentCampaigns,
    leadsByStatus,
  ] = await Promise.all([
    Lead.count(),
    Lead.count({ where: { isValid: true } }),
    ContactBatch.count(),
    Campaign.count(),
    CampaignLog.count({ where: { channel: 'sms',   status: 'sent' } }),
    CampaignLog.count({ where: { channel: 'email', status: 'sent' } }),
    CampaignLog.count({ where: { status: 'failed' } }),
    Campaign.findAll({ order: [['created_at','DESC']], limit: 5 }),
    Lead.findAll({
      attributes: ['status', [fn('COUNT', col('id')), 'count']],
      where:      { isValid: true },
      group:      ['status'],
      raw:        true,
    }),
  ]);

  res.json({
    success: true,
    stats: {
      totalLeads, validLeads, totalBatches, totalCampaigns,
      smsSent, emailSent, failed,
      totalSent: smsSent + emailSent,
    },
    leadsByStatus,
    recentCampaigns,
  });
}));

/* ── GET /api/dashboard/activity – last 30d sent per day ─── */
router.get('/activity', asyncWrap(async (req, res) => {
  const rows = await CampaignLog.findAll({
    attributes: [
      [fn('DATE', col('sent_at')),         'date'],
      [fn('COUNT', col('id')),             'total'],
      [fn('SUM', literal("channel='sms'")), 'sms'],
      [fn('SUM', literal("channel='email'")),'email'],
    ],
    where:  { status: 'sent', sentAt: { [require('sequelize').Op.ne]: null } },
    group:  [fn('DATE', col('sent_at'))],
    order:  [[fn('DATE', col('sent_at')), 'ASC']],
    limit:  30,
    raw:    true,
  });
  res.json({ success: true, activity: rows });
}));

module.exports = router;
