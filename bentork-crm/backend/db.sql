-- ============================================================
-- Bentork Industries – Cold SMS / Email Automation Platform
-- MySQL Schema
-- ============================================================

CREATE DATABASE IF NOT EXISTS bentork
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE bentork;

-- ── Uploaded contact batches ──────────────────────────────────
CREATE TABLE IF NOT EXISTS contact_batches (
  id           INT UNSIGNED     AUTO_INCREMENT PRIMARY KEY,
  file_name    VARCHAR(255)     NOT NULL,
  total_rows   INT UNSIGNED     NOT NULL DEFAULT 0,
  valid_rows   INT UNSIGNED     NOT NULL DEFAULT 0,
  invalid_rows INT UNSIGNED     NOT NULL DEFAULT 0,
  uploaded_by  VARCHAR(100)     DEFAULT 'system',
  created_at   TIMESTAMP        DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- ── Individual leads (one row per person) ─────────────────────
CREATE TABLE IF NOT EXISTS leads (
  id            INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  batch_id      INT UNSIGNED    NOT NULL,
  name          VARCHAR(150)    NOT NULL,
  phone         VARCHAR(20)     NOT NULL,
  email         VARCHAR(200)    DEFAULT NULL,
  is_valid      TINYINT(1)      NOT NULL DEFAULT 1,
  invalid_reason VARCHAR(300)   DEFAULT NULL,
  status        ENUM('new','contacted','replied','opted_out')
                                NOT NULL DEFAULT 'new',
  created_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (batch_id) REFERENCES contact_batches(id)
              ON DELETE CASCADE,
  INDEX idx_batch   (batch_id),
  INDEX idx_phone   (phone),
  INDEX idx_status  (status)
) ENGINE=InnoDB;

-- ── Campaigns (one per blast) ─────────────────────────────────
CREATE TABLE IF NOT EXISTS campaigns (
  id            INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(200)    NOT NULL,
  type          ENUM('sms','email','both') NOT NULL DEFAULT 'sms',
  message_body  TEXT            NOT NULL,
  email_subject VARCHAR(300)    DEFAULT NULL,
  email_body    TEXT            DEFAULT NULL,
  status        ENUM('draft','running','completed','failed','paused')
                                NOT NULL DEFAULT 'draft',
  total_targets INT UNSIGNED    NOT NULL DEFAULT 0,
  sent_count    INT UNSIGNED    NOT NULL DEFAULT 0,
  failed_count  INT UNSIGNED    NOT NULL DEFAULT 0,
  scheduled_at  TIMESTAMP       DEFAULT NULL,
  started_at    TIMESTAMP       DEFAULT NULL,
  completed_at  TIMESTAMP       DEFAULT NULL,
  created_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP
                                ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_status  (status),
  INDEX idx_type    (type)
) ENGINE=InnoDB;

-- ── Per-lead campaign delivery log ───────────────────────────
CREATE TABLE IF NOT EXISTS campaign_logs (
  id            INT UNSIGNED    AUTO_INCREMENT PRIMARY KEY,
  campaign_id   INT UNSIGNED    NOT NULL,
  lead_id       INT UNSIGNED    NOT NULL,
  channel       ENUM('sms','email') NOT NULL,
  status        ENUM('pending','sent','failed','skipped') NOT NULL DEFAULT 'pending',
  provider_id   VARCHAR(200)    DEFAULT NULL,   -- Twilio SID / SES MessageId
  error_msg     TEXT            DEFAULT NULL,
  sent_at       TIMESTAMP       DEFAULT NULL,
  created_at    TIMESTAMP       DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (campaign_id) REFERENCES campaigns(id) ON DELETE CASCADE,
  FOREIGN KEY (lead_id)     REFERENCES leads(id)     ON DELETE CASCADE,
  INDEX idx_campaign (campaign_id),
  INDEX idx_lead     (lead_id),
  INDEX idx_status   (status)
) ENGINE=InnoDB;

-- ── Dashboard snapshot (denormalised for fast reads) ─────────
CREATE TABLE IF NOT EXISTS dashboard_stats (
  id                 INT UNSIGNED  AUTO_INCREMENT PRIMARY KEY,
  total_leads        INT UNSIGNED  NOT NULL DEFAULT 0,
  total_campaigns    INT UNSIGNED  NOT NULL DEFAULT 0,
  total_sms_sent     INT UNSIGNED  NOT NULL DEFAULT 0,
  total_emails_sent  INT UNSIGNED  NOT NULL DEFAULT 0,
  total_failed       INT UNSIGNED  NOT NULL DEFAULT 0,
  last_updated       TIMESTAMP     DEFAULT CURRENT_TIMESTAMP
                                   ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO dashboard_stats (total_leads, total_campaigns, total_sms_sent, total_emails_sent, total_failed)
VALUES (0, 0, 0, 0, 0);

-- ── Helpful views ─────────────────────────────────────────────
CREATE OR REPLACE VIEW v_campaign_summary AS
  SELECT
    c.id,
    c.name,
    c.type,
    c.status,
    c.total_targets,
    c.sent_count,
    c.failed_count,
    ROUND((c.sent_count / NULLIF(c.total_targets,0)) * 100, 1) AS delivery_pct,
    c.created_at
  FROM campaigns c;
