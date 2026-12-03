'use strict';
/* npm run set-password  ->  prints ADMIN_PASSWORD_HASH (and SESSION_SECRET if missing) and updates .env */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const readline = require('readline');
const bcrypt = require('bcryptjs');

const envFile = path.join(__dirname, '..', '.env');
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
const ask = (q) => new Promise((r) => rl.question(q, r));

(async () => {
  const pw = process.argv[2] || (await ask('New admin password (min 10 chars): '));
  rl.close();
  if (!pw || pw.length < 10) { console.error('Password must be at least 10 characters.'); process.exit(1); }
  const hash = bcrypt.hashSync(pw, 12);
  let env = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
  const set = (k, v) => { const re = new RegExp(`^${k}=.*$`, 'm'); env = re.test(env) ? env.replace(re, () => `${k}=${v}`) : `${env}${env && !env.endsWith('\n') ? '\n' : ''}${k}=${v}\n`; };
  set('ADMIN_PASSWORD_HASH', hash);
  if (!/^SESSION_SECRET=.+/m.test(env)) set('SESSION_SECRET', crypto.randomBytes(48).toString('hex'));
  fs.writeFileSync(envFile, env);
  console.log('Saved to .env. If you deploy with dashboard env vars instead, set:\nADMIN_PASSWORD_HASH=' + hash.replace(/\$/g, '\$'));
})();
