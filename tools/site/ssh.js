// Run a shell command on the hosting over SSH (key from secret MARMAR_SSH_KEY). Same resource limits as the site.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');
const HOST = 'marmarca@server64.areait.lv';
function ssh(cmd, timeout = 120000) {
  if (!process.env.MARMAR_SSH_KEY) throw new Error('MARMAR_SSH_KEY secret is not set');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mmssh-'));
  const key = path.join(dir, 'id');
  let k = process.env.MARMAR_SSH_KEY.trim();
  if (!k.startsWith('-----')) k = Buffer.from(k, 'base64').toString('utf8'); // stored as one-line base64 (multi-line secrets get masked line by line in logs)
  fs.writeFileSync(key, k.trim() + '\n', { mode: 0o600 });
  try {
    return execFileSync('ssh', ['-i', key, '-o', 'StrictHostKeyChecking=accept-new', '-o', 'BatchMode=yes',
      '-o', 'ConnectTimeout=30', HOST, cmd], { encoding: 'utf8', timeout, maxBuffer: 20 * 1024 * 1024 });
  } finally { fs.rmSync(dir, { recursive: true, force: true }); }
}
module.exports = ssh;
