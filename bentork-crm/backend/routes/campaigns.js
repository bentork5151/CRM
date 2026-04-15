'use strict';
const express = require('express');
const { Op }  = require('sequelize');
const { Campaign, CampaignLog, Lead, ContactBatch } = require('../config/models');
const { dispatchCampaign } = require('../services/dispatcher');
const { asyncWrap }        = require('../middleware/errors');

const router = express.Router();

/* ── POST /api/campaigns – create a new campaign ────────────── */
router.post('/', asyncWrap(async (req, res) => {
  const {
    name, type = 'sms', messageBody, emailSubject, emailBody,
    batchIds = [], leadIds = [], filterStatus,
  } = req.body;

  if (!name)        return res.status(400).json({ success: false, message: 'Campaign name is required.' });
  if (!messageBody) return res.status(400).json({ success: false, message: 'Message body is required.'  });

  // ── Resolve target leads ────────────────────────────────────
  let targetLeads = [];
  if (leadIds.length > 0) {
    targetLeads = await Lead.findAll({ where: { id: leadIds, isValid: true } });
  } else if (batchIds.length > 0) {
    const where = { batchId: batchIds, isValid: true };
    if (filterStatus) where.status = filterStatus;
    targetLeads = await Lead.findAll({ where });
  } else {
    return res.status(400).json({ success: false, message: 'Provide batchIds or leadIds.' });
  }

  if (targetLeads.length === 0) {
    return res.status(400).json({ success: false, message: 'No valid leads found for the selected criteria.' });
  }

  // ── Create campaign ─────────────────────────────────────────
  const campaign = await Campaign.create({
    name, type, messageBody, emailSubject, emailBody,
    totalTargets: type === 'both' ? targetLeads.length * 2 : targetLeads.length,
    status: 'draft',
  });

  // ── Create pending logs ──────────────────────────────────────
  const channels = type === 'both' ? ['sms', 'email'] : [type];
  const logRows  = [];
  for (const lead of targetLeads) {
    for (const channel of channels) {
      if (channel === 'email' && !lead.email) continue;   // skip leads with no email
      logRows.push({ campaignId: campaign.id, leadId: lead.id, channel, status: 'pending' });
    }
  }
  await CampaignLog.bulkCreate(logRows);
  // Correct totalTargets to actual log count
  await campaign.update({ totalTargets: logRows.length });

  res.status(201).json({ success: true, message: 'Campaign created.', campaign });
}));

/* ── POST /api/campaigns/:id/launch – fire campaign ─────────── */
router.post('/:id/launch', asyncWrap(async (req, res) => {
  const campaign = await Campaign.findByPk(req.params.id);
  if (!campaign) return res.status(404).json({ success: false, message: 'Campaign not found.' });
  if (['running', 'completed'].includes(campaign.status)) {
    return res.status(409).json({ success: false, message: `Campaign is already ${campaign.status}.` });
  }

  // Fire async – do NOT await (returns immediately to client)
  const io = req.app.get('io');
  dispatchCampaign(campaign.id, io).catch((err) =>
    console.error('[DISPATCH ERROR]', err.message)
  );

  res.json({ success: true, message: 'Campaign launched. Check progress via GET /api/campaigns/:id.' });
}));

/* ── GET /api/campaigns – list ───────────────────────────────── */
router.get('/', asyncWrap(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const where = {};
  if (status) where.status = status;

  const { count, rows } = await Campaign.findAndCountAll({
    where, order: [['created_at', 'DESC']],
    limit: parseInt(limit), offset: (parseInt(page) - 1) * parseInt(limit),
  });
  res.json({ success: true, campaigns: rows, total: count });
}));

/* ── GET /api/campaigns/:id – detail + log summary ──────────── */
router.get('/:id', asyncWrap(async (req, res) => {
  const campaign = await Campaign.findByPk(req.params.id, {
    include: [{
      model: CampaignLog, as: 'logs', limit: 200,
      include: [{ model: Lead, as: 'lead', attributes: ['id','name','phone','email'] }],
    }],
  });
  if (!campaign) return res.status(404).json({ success: false, message: 'Not found.' });
  res.json({ success: true, campaign });
}));

/* ── DELETE /api/campaigns/:id ───────────────────────────────── */
router.delete('/:id', asyncWrap(async (req, res) => {
  const campaign = await Campaign.findByPk(req.params.id);
  if (!campaign) return res.status(404).json({ success: false, message: 'Not found.' });
  if (campaign.status === 'running') {
    return res.status(409).json({ success: false, message: 'Cannot delete a running campaign.' });
  }
  await campaign.destroy();
  res.json({ success: true, message: 'Campaign deleted.' });
}));

module.exports = router;
