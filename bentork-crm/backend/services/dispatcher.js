'use strict';
require('dotenv').config();

/* ────────────────────────────────────────────────────────────
   Twilio SMS Sender
   Falls back to a "simulation" mode when credentials are absent
   so the UI still works without a live Twilio account.
──────────────────────────────────────────────────────────── */
let twilioClient = null;
function getTwilio() {
  if (twilioClient) return twilioClient;
  const sid   = process.env.TWILIO_ACCOUNT_SID;
  const token = process.env.TWILIO_AUTH_TOKEN;
  if (sid && token && sid !== 'ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx') {
    twilioClient = require('twilio')(sid, token);
  }
  return twilioClient;
}

/**
 * Send a single SMS.
 * @returns {{ success: boolean, providerId?: string, error?: string }}
 */
async function sendSMS(to, body) {
  const client = getTwilio();
  if (!client) {
    // ── SIMULATION MODE ───────────────────────────────────────
    console.log(`[SMS SIM] To: ${to} | "${body.slice(0, 60)}..."`);
    await delay(80);          // simulate network latency
    // Randomly fail ~5% in simulation for realistic stats
    if (Math.random() < 0.05) return { success: false, error: 'Simulated send failure' };
    return { success: true, providerId: `SIM_${Date.now()}_${Math.random().toString(36).slice(2,8)}` };
  }

  try {
    const msg = await client.messages.create({
      from: process.env.TWILIO_FROM_NUMBER,
      to,
      body,
    });
    return { success: true, providerId: msg.sid };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/* ────────────────────────────────────────────────────────────
   Nodemailer Email Sender
──────────────────────────────────────────────────────────── */
let mailer = null;
function getMailer() {
  if (mailer) return mailer;
  const nodemailer = require('nodemailer');
  const host = process.env.SMTP_HOST;
  if (!host || host === 'smtp.gmail.com' && !process.env.SMTP_PASS) {
    // Ethereal stub – catches sent mail without actually delivering
    return null;
  }
  mailer = nodemailer.createTransport({
    host:   process.env.SMTP_HOST,
    port:   parseInt(process.env.SMTP_PORT) || 587,
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  return mailer;
}

/**
 * Send a single email.
 * @returns {{ success: boolean, providerId?: string, error?: string }}
 */
async function sendEmail(to, subject, htmlBody) {
  const transport = getMailer();
  if (!transport) {
    console.log(`[EMAIL SIM] To: ${to} | Subject: ${subject}`);
    await delay(80);
    if (Math.random() < 0.05) return { success: false, error: 'Simulated email failure' };
    return { success: true, providerId: `ESIM_${Date.now()}` };
  }

  try {
    const info = await transport.sendMail({
      from: process.env.EMAIL_FROM || 'Bentork Industries <noreply@bentork.com>',
      to,
      subject,
      html: htmlBody,
    });
    return { success: true, providerId: info.messageId };
  } catch (err) {
    return { success: false, error: err.message };
  }
}

/* ────────────────────────────────────────────────────────────
   Bulk Campaign Dispatcher
   Processes leads in batches, updates DB in real-time.
──────────────────────────────────────────────────────────── */
const { Campaign, CampaignLog, Lead } = require('../config/models');

const BATCH_SIZE  = 10;   // concurrent sends per tick
const RATE_DELAY  = 500;  // ms between batches (respect provider rate limits)

/**
 * Dispatch a campaign (runs asynchronously – call without await from route).
 * Emits events to an optional Socket.io instance.
 */
async function dispatchCampaign(campaignId, io = null) {
  const campaign = await Campaign.findByPk(campaignId);
  if (!campaign) throw new Error('Campaign not found');

  await campaign.update({ status: 'running', startedAt: new Date() });

  const logs = await CampaignLog.findAll({
    where:   { campaignId, status: 'pending' },
    include: [{ model: Lead, as: 'lead' }],
  });

  let sentCount   = campaign.sentCount;
  let failedCount = campaign.failedCount;

  for (let i = 0; i < logs.length; i += BATCH_SIZE) {
    const chunk = logs.slice(i, i + BATCH_SIZE);

    await Promise.all(chunk.map(async (log) => {
      const lead = log.lead;
      if (!lead) {
        await log.update({ status: 'skipped', errorMsg: 'Lead not found' });
        return;
      }

      let result;
      if (log.channel === 'sms') {
        result = await sendSMS(lead.phone, campaign.messageBody);
      } else {
        if (!lead.email) {
          result = { success: false, error: 'No email address' };
        } else {
          result = await sendEmail(
            lead.email,
            campaign.emailSubject || campaign.name,
            campaign.emailBody   || `<p>${campaign.messageBody}</p>`
          );
        }
      }

      if (result.success) {
        sentCount++;
        await log.update({ status: 'sent', providerId: result.providerId, sentAt: new Date() });
        await lead.update({ status: 'contacted' });
      } else {
        failedCount++;
        await log.update({ status: 'failed', errorMsg: result.error });
      }
    }));

    // Persist running progress
    await campaign.update({ sentCount, failedCount });
    if (io) io.emit('campaign_progress', { campaignId, sentCount, failedCount, total: campaign.totalTargets });

    if (i + BATCH_SIZE < logs.length) await delay(RATE_DELAY);
  }

  const finalStatus = failedCount === logs.length && logs.length > 0 ? 'failed' : 'completed';
  await campaign.update({ status: finalStatus, completedAt: new Date(), sentCount, failedCount });
  if (io) io.emit('campaign_done', { campaignId, status: finalStatus, sentCount, failedCount });
}

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

module.exports = { sendSMS, sendEmail, dispatchCampaign };
