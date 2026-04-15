const { DataTypes } = require('sequelize');
const sequelize = require('../config/database');

/* ── ContactBatch ─────────────────────────────────────────── */
const ContactBatch = sequelize.define('ContactBatch', {
  id:          { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  fileName:    { type: DataTypes.STRING(255), allowNull: false,  field: 'file_name'    },
  totalRows:   { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: 'total_rows'  },
  validRows:   { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: 'valid_rows'  },
  invalidRows: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: 'invalid_rows'},
  uploadedBy:  { type: DataTypes.STRING(100),       defaultValue: 'system', field: 'uploaded_by' },
}, { tableName: 'contact_batches', underscored: true });

/* ── Lead ─────────────────────────────────────────────────── */
const Lead = sequelize.define('Lead', {
  id:            { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  batchId:       { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'batch_id' },
  name:          { type: DataTypes.STRING(150),      allowNull: false },
  phone:         { type: DataTypes.STRING(20),       allowNull: false },
  email:         { type: DataTypes.STRING(200),      allowNull: true  },
  isValid:       { type: DataTypes.BOOLEAN,          defaultValue: true, field: 'is_valid' },
  invalidReason: { type: DataTypes.STRING(300),      allowNull: true,  field: 'invalid_reason' },
  status:        { type: DataTypes.ENUM('new','contacted','replied','opted_out'), defaultValue: 'new' },
}, { tableName: 'leads', underscored: true });

/* ── Campaign ─────────────────────────────────────────────── */
const Campaign = sequelize.define('Campaign', {
  id:           { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  name:         { type: DataTypes.STRING(200), allowNull: false },
  type:         { type: DataTypes.ENUM('sms','email','both'), defaultValue: 'sms' },
  messageBody:  { type: DataTypes.TEXT, allowNull: false, field: 'message_body' },
  emailSubject: { type: DataTypes.STRING(300), allowNull: true,  field: 'email_subject' },
  emailBody:    { type: DataTypes.TEXT, allowNull: true,  field: 'email_body' },
  status:       { type: DataTypes.ENUM('draft','running','completed','failed','paused'), defaultValue: 'draft' },
  totalTargets: { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: 'total_targets' },
  sentCount:    { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: 'sent_count'    },
  failedCount:  { type: DataTypes.INTEGER.UNSIGNED, defaultValue: 0, field: 'failed_count'  },
  scheduledAt:  { type: DataTypes.DATE, allowNull: true, field: 'scheduled_at'  },
  startedAt:    { type: DataTypes.DATE, allowNull: true, field: 'started_at'    },
  completedAt:  { type: DataTypes.DATE, allowNull: true, field: 'completed_at'  },
}, { tableName: 'campaigns', underscored: true });

/* ── CampaignLog ──────────────────────────────────────────── */
const CampaignLog = sequelize.define('CampaignLog', {
  id:          { type: DataTypes.INTEGER.UNSIGNED, primaryKey: true, autoIncrement: true },
  campaignId:  { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'campaign_id' },
  leadId:      { type: DataTypes.INTEGER.UNSIGNED, allowNull: false, field: 'lead_id'     },
  channel:     { type: DataTypes.ENUM('sms','email'), allowNull: false },
  status:      { type: DataTypes.ENUM('pending','sent','failed','skipped'), defaultValue: 'pending' },
  providerId:  { type: DataTypes.STRING(200), allowNull: true, field: 'provider_id' },
  errorMsg:    { type: DataTypes.TEXT, allowNull: true, field: 'error_msg' },
  sentAt:      { type: DataTypes.DATE, allowNull: true, field: 'sent_at' },
}, { tableName: 'campaign_logs', underscored: true });

/* ── Associations ─────────────────────────────────────────── */
ContactBatch.hasMany(Lead, { foreignKey: 'batchId', as: 'leads', onDelete: 'CASCADE' });
Lead.belongsTo(ContactBatch, { foreignKey: 'batchId', as: 'batch' });

Campaign.hasMany(CampaignLog, { foreignKey: 'campaignId', as: 'logs', onDelete: 'CASCADE' });
CampaignLog.belongsTo(Campaign, { foreignKey: 'campaignId', as: 'campaign' });

Lead.hasMany(CampaignLog, { foreignKey: 'leadId', as: 'logs', onDelete: 'CASCADE' });
CampaignLog.belongsTo(Lead, { foreignKey: 'leadId', as: 'lead' });

module.exports = { sequelize, ContactBatch, Lead, Campaign, CampaignLog };
