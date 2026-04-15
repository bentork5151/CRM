'use strict';
const express = require('express');
const multer  = require('multer');
const path    = require('path');
const XLSX    = require('xlsx');
const fs      = require('fs');
const { v4: uuid } = require('uuid');

const { ContactBatch, Lead } = require('../config/models');
const { parseExcelRows }     = require('../services/excelParser');
const { asyncWrap }          = require('../middleware/errors');

const router = express.Router();

/* ── Multer config ─────────────────────────────────────────── */
const UPLOAD_DIR = path.join(__dirname, '..', process.env.UPLOAD_DIR || 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOAD_DIR),
  filename:    (req, file, cb) => cb(null, `${uuid()}-${file.originalname}`),
});

const MAX_MB   = parseInt(process.env.MAX_FILE_SIZE_MB) || 10;
const upload   = multer({
  storage,
  limits: { fileSize: MAX_MB * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (['.xlsx', '.xls', '.csv'].includes(ext)) return cb(null, true);
    cb(new Error('Only .xlsx, .xls or .csv files are accepted.'));
  },
});

/* ────────────────────────────────────────────────────────────
   POST /api/upload/preview
   Parses the Excel and returns a preview (does NOT save to DB).
──────────────────────────────────────────────────────────── */
router.post('/preview', upload.single('file'), asyncWrap(async (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

  let rows;
  try {
    const wb   = XLSX.readFile(req.file.path, { cellDates: true });
    const ws   = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  } catch {
    fs.unlinkSync(req.file.path);
    return res.status(422).json({ success: false, message: 'Could not read Excel file. Make sure it is not password-protected.' });
  }

  let parsed;
  try {
    parsed = parseExcelRows(rows, req.file.originalname);
  } catch (parseErr) {
    fs.unlinkSync(req.file.path);
    return res.status(422).json({ success: false, message: parseErr.message });
  }

  // Keep the temp file path in session/query so /confirm can re-use it
  res.json({
    success:  true,
    tempFile: req.file.filename,
    summary:  parsed.summary,
    valid:    parsed.valid.slice(0, 200),     // cap preview at 200 rows
    invalid:  parsed.invalid.slice(0, 50),
    totalValid:   parsed.valid.length,
    totalInvalid: parsed.invalid.length,
  });
}));

/* ────────────────────────────────────────────────────────────
   POST /api/upload/confirm
   Saves validated rows to MySQL contact_batches + leads.
──────────────────────────────────────────────────────────── */
router.post('/confirm', asyncWrap(async (req, res) => {
  const { tempFile, fileName, includeInvalid = false } = req.body;
  if (!tempFile) return res.status(400).json({ success: false, message: 'tempFile is required.' });

  const filePath = path.join(UPLOAD_DIR, tempFile);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ success: false, message: 'Temp file expired or not found. Please re-upload.' });
  }

  let rows;
  try {
    const wb = XLSX.readFile(filePath, { cellDates: true });
    const ws = wb.Sheets[wb.SheetNames[0]];
    rows = XLSX.utils.sheet_to_json(ws, { header: 1, defval: '' });
  } catch {
    return res.status(422).json({ success: false, message: 'Could not re-read temp file.' });
  }

  const parsed = parseExcelRows(rows, fileName || tempFile);

  // Create batch record
  const batch = await ContactBatch.create({
    fileName:    fileName || tempFile,
    totalRows:   parsed.summary.totalRows,
    validRows:   parsed.summary.validRows,
    invalidRows: parsed.summary.invalidRows,
  });

  // Bulk-insert valid leads
  const validLeads = parsed.valid.map((r) => ({
    batchId: batch.id,
    name:    r.name,
    phone:   r.phone,
    email:   r.email,
    isValid: true,
  }));

  const invalidLeads = includeInvalid
    ? parsed.invalid.map((r) => ({
        batchId:       batch.id,
        name:          r.name,
        phone:         r.phone,
        email:         r.email || null,
        isValid:       false,
        invalidReason: r.errors.join('; '),
      }))
    : [];

  await Lead.bulkCreate([...validLeads, ...invalidLeads], { ignoreDuplicates: false });

  // Clean up temp file
  fs.unlink(filePath, () => {});

  res.status(201).json({
    success:    true,
    message:    `Batch saved: ${parsed.summary.validRows} valid, ${parsed.summary.invalidRows} invalid rows.`,
    batchId:    batch.id,
    summary:    parsed.summary,
  });
}));

/* ── GET /api/upload/batches – list all batches ────────────── */
router.get('/batches', asyncWrap(async (req, res) => {
  const batches = await ContactBatch.findAll({
    order: [['created_at', 'DESC']],
    limit: 50,
  });
  res.json({ success: true, batches });
}));

/* ── GET /api/upload/batches/:id/leads – paginated leads ────── */
router.get('/batches/:id/leads', asyncWrap(async (req, res) => {
  const { page = 1, limit = 50, valid } = req.query;
  const where = { batchId: req.params.id };
  if (valid !== undefined) where.isValid = valid === 'true';

  const offset = (parseInt(page) - 1) * parseInt(limit);
  const { count, rows } = await Lead.findAndCountAll({
    where, order: [['id', 'ASC']],
    limit: parseInt(limit), offset,
  });

  res.json({ success: true, leads: rows, total: count, page: parseInt(page), pages: Math.ceil(count / limit) });
}));

/* ── DELETE /api/upload/batches/:id ──────────────────────────── */
router.delete('/batches/:id', asyncWrap(async (req, res) => {
  const batch = await ContactBatch.findByPk(req.params.id);
  if (!batch) return res.status(404).json({ success: false, message: 'Batch not found.' });
  await batch.destroy();
  res.json({ success: true, message: 'Batch and all associated leads deleted.' });
}));

module.exports = router;
