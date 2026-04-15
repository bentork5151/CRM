'use strict';

/**
 * Acceptable column header variants  →  canonical key
 * Case-insensitive, whitespace-stripped matching.
 */
const COLUMN_ALIASES = {
  name:  ['name', 'full name', 'fullname', 'contact name', 'customer name', 'person'],
  phone: ['phone', 'phone no', 'phone no.', 'phone number', 'mobile', 'mobile no',
          'mobile number', 'contact', 'tel', 'telephone', 'cell', 'whatsapp'],
  email: ['email', 'email address', 'e-mail', 'e mail', 'mail', 'emailid', 'email id'],
};

/** Strip non-digit chars for phone normalisation */
const digitsOnly = (str) => String(str).replace(/\D/g, '');

/** Loose e-mail regex */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validate a single phone string.
 * Returns { valid: true, normalised } or { valid: false, reason }
 */
function validatePhone(raw) {
  if (!raw && raw !== 0) return { valid: false, reason: 'Missing phone number' };
  const digits = digitsOnly(raw);
  if (digits.length < 7)  return { valid: false, reason: `Phone too short (${digits.length} digits)` };
  if (digits.length > 15) return { valid: false, reason: `Phone too long (${digits.length} digits)` };
  // Normalise to E.164-ish: prefix + for international
  const normalised = digits.startsWith('0') ? '+91' + digits.slice(1) : '+' + digits;
  return { valid: true, normalised };
}

/**
 * Map raw header row to canonical keys.
 * Returns { mapping, missing } where mapping = { canonicalKey: colIndex }
 */
function mapHeaders(headerRow) {
  const mapping  = {};
  const rawLower = headerRow.map((h) => String(h ?? '').trim().toLowerCase());

  for (const [canonical, aliases] of Object.entries(COLUMN_ALIASES)) {
    const idx = rawLower.findIndex((h) => aliases.includes(h));
    if (idx !== -1) mapping[canonical] = idx;
  }

  const required = ['name', 'phone'];
  const missing  = required.filter((k) => mapping[k] === undefined);
  return { mapping, missing };
}

/**
 * Parse & validate an array of raw XLSX rows (arrays).
 * @param {Array[]}  rows       – 2-D array from xlsx (including header)
 * @param {string}   fileName
 * @returns {{ valid: object[], invalid: object[], summary: object }}
 */
function parseExcelRows(rows, fileName = 'upload') {
  if (!rows || rows.length < 2) {
    throw new Error('File appears empty or has only a header row.');
  }

  const headerRow = rows[0].map((h) => String(h ?? '').trim());
  const { mapping, missing } = mapHeaders(headerRow);

  if (missing.length > 0) {
    throw new Error(
      `Required column(s) not found: ${missing.join(', ')}.\n` +
      `Detected headers: ${headerRow.join(', ')}\n` +
      `Accepted names for "name": ${COLUMN_ALIASES.name.join(', ')}\n` +
      `Accepted names for "phone": ${COLUMN_ALIASES.phone.join(', ')}`
    );
  }

  const valid   = [];
  const invalid = [];
  const seen    = new Set();           // deduplicate phone numbers

  for (let i = 1; i < rows.length; i++) {
    const row = rows[i];
    // Skip completely blank rows
    if (!row || row.every((cell) => cell === undefined || cell === null || cell === '')) continue;

    const rawName  = String(row[mapping.name]  ?? '').trim();
    const rawPhone = row[mapping.phone];
    const rawEmail = mapping.email !== undefined ? String(row[mapping.email] ?? '').trim() : '';

    const errors = [];

    // ── Name ──────────────────────────────────────
    if (!rawName) errors.push('Missing name');

    // ── Phone ─────────────────────────────────────
    const phoneCheck = validatePhone(rawPhone);
    if (!phoneCheck.valid) errors.push(phoneCheck.reason);

    // ── Email (optional but validated if present) ──
    let emailClean = '';
    if (rawEmail) {
      if (!EMAIL_RE.test(rawEmail)) {
        errors.push(`Invalid email format: ${rawEmail}`);
      } else {
        emailClean = rawEmail.toLowerCase();
      }
    }

    // ── Duplicate phone ────────────────────────────
    const normPhone = phoneCheck.valid ? phoneCheck.normalised : rawPhone;
    if (phoneCheck.valid && seen.has(normPhone)) {
      errors.push(`Duplicate phone number: ${normPhone}`);
    } else if (phoneCheck.valid) {
      seen.add(normPhone);
    }

    const record = {
      rowNumber: i + 1,
      name:  rawName  || '(blank)',
      phone: phoneCheck.valid ? phoneCheck.normalised : String(rawPhone ?? ''),
      email: emailClean || null,
    };

    if (errors.length > 0) {
      invalid.push({ ...record, errors });
    } else {
      valid.push(record);
    }
  }

  return {
    valid,
    invalid,
    summary: {
      fileName,
      totalRows:   valid.length + invalid.length,
      validRows:   valid.length,
      invalidRows: invalid.length,
    },
  };
}

module.exports = { parseExcelRows, validatePhone, mapHeaders };
