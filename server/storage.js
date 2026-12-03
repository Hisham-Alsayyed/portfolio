'use strict';
const fs = require('fs/promises');
const path = require('path');
const cfg = require('./config');
const { validateContent } = require('./validate');

const BACKUP_RE = /^content-\d{8}-\d{9}\.json$/;
let chain = Promise.resolve();
const serial = (fn) => { const run = chain.then(fn, fn); chain = run.catch(() => {}); return run; };

const readContent = async () => JSON.parse(await fs.readFile(cfg.contentFile, 'utf8'));

async function atomicWrite(file, text) {
  const tmp = `${file}.${process.pid}.${Date.now()}.tmp`;
  await fs.writeFile(tmp, text, 'utf8');
  await fs.rename(tmp, file);
}

const stamp = () => {
  const d = new Date(), p = (n, l = 2) => String(n).padStart(l, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${p(d.getMilliseconds(), 3)}`;
};

async function listBackups() {
  await fs.mkdir(cfg.backupDir, { recursive: true });
  const names = (await fs.readdir(cfg.backupDir)).filter((n) => BACKUP_RE.test(n)).sort().reverse();
  return Promise.all(names.map(async (name) => ({ name, size: (await fs.stat(path.join(cfg.backupDir, name))).size, time: (await fs.stat(path.join(cfg.backupDir, name))).mtime })));
}

/** Writes content atomically, after backing up the previous version (keeps the last N backups). */
const writeContent = (value) => serial(async () => {
  await fs.mkdir(cfg.backupDir, { recursive: true });
  try { await fs.copyFile(cfg.contentFile, path.join(cfg.backupDir, `content-${stamp()}.json`)); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  await atomicWrite(cfg.contentFile, JSON.stringify(value, null, 2) + '\n');
  const all = (await fs.readdir(cfg.backupDir)).filter((n) => BACKUP_RE.test(n)).sort().reverse();
  await Promise.all(all.slice(cfg.maxBackups).map((n) => fs.unlink(path.join(cfg.backupDir, n)).catch(() => {})));
});

async function restoreBackup(name) {
  if (!BACKUP_RE.test(name)) { const e = new Error('Invalid backup name'); e.status = 400; throw e; }
  let raw;
  try { raw = JSON.parse(await fs.readFile(path.join(cfg.backupDir, name), 'utf8')); } catch (e) { const x = new Error('Backup not found'); x.status = 404; throw x; }
  const v = validateContent(raw);
  if (!v.ok) { const e = new Error('Backup is not valid'); e.status = 422; throw e; }
  await writeContent(v.value);
  return v.value;
}

async function readPrivate() { try { return JSON.parse(await fs.readFile(cfg.privateFile, 'utf8')); } catch (e) { return {}; } }
async function writePrivate(obj) { await fs.mkdir(path.dirname(cfg.privateFile), { recursive: true }); await atomicWrite(cfg.privateFile, JSON.stringify(obj)); }

module.exports = { readContent, writeContent, listBackups, restoreBackup, readPrivate, writePrivate };
