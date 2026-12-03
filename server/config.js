'use strict';
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const root = path.join(__dirname, '..');
module.exports = {
  root,
  port: Number(process.env.PORT) || 3000,
  isProd: process.env.NODE_ENV === 'production',
  sessionSecret: process.env.SESSION_SECRET || '',
  envPasswordHash: process.env.ADMIN_PASSWORD_HASH || '',
  dataDir: path.join(root, 'data'),
  contentFile: path.join(root, 'data', 'content.json'),
  backupDir: path.join(root, 'data', 'backups'),
  privateFile: path.join(root, 'data', 'private', 'admin.json'),
  settingsFile: path.join(root, 'data', 'private', 'settings.json'),
  messagesFile: path.join(root, 'data', 'private', 'messages.json'),
  uploadDir: path.join(root, 'assets', 'uploads'),
  maxBackups: 10,
  maxImageBytes: 3 * 1024 * 1024,
  maxPdfBytes: 5 * 1024 * 1024
};
