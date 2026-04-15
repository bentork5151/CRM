'use strict';
const express = require('express');
const { Op }  = require('sequelize');
const { Lead, ContactBatch } = require('../config/models');
const { asyncWrap }          = require('../middleware/errors');

const router = express.Router();

/* ── GET /api/leads ─────────────────────────────────────────── */
router.get('/', asyncWrap(async (req, res) => {
  const { search, status, batchId, isValid, page = 1, limit = 50 } = req.query;
  const where = {};
  if (status)  where.status  = status;
  if (batchId) where.batchId = batchId;
  if (isValid !== undefined) where.isValid = isValid === 'true';
  if (search) {
    where[Op.or] = [
      { name:  { [Op.like]: `%${search}%` } },
      { phone: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
    ];
  }
  const offset = (parseInt(page) - 1) * parseInt(limit);
  const { count, rows } = await Lead.findAndCountAll({
    where,
    include: [{ model: ContactBatch, as: 'batch', attributes: ['id','fileName','createdAt'] }],
    order: [['id', 'DESC']],
    limit: parseInt(limit), offset,
  });
  res.json({ success: true, leads: rows, total: count, page: parseInt(page), pages: Math.ceil(count / limit) });
}));

/* ── PUT /api/leads/:id/status ───────────────────────────────── */
router.put('/:id/status', asyncWrap(async (req, res) => {
  const { status } = req.body;
  const allowed = ['new','contacted','replied','opted_out'];
  if (!allowed.includes(status)) return res.status(400).json({ success: false, message: `status must be one of ${allowed.join(', ')}` });
  const lead = await Lead.findByPk(req.params.id);
  if (!lead) return res.status(404).json({ success: false, message: 'Lead not found.' });
  await lead.update({ status });
  res.json({ success: true, lead });
}));

/* ── DELETE /api/leads/:id ───────────────────────────────────── */
router.delete('/:id', asyncWrap(async (req, res) => {
  const lead = await Lead.findByPk(req.params.id);
  if (!lead) return res.status(404).json({ success: false, message: 'Lead not found.' });
  await lead.destroy();
  res.json({ success: true, message: 'Lead deleted.' });
}));

module.exports = router;
