// Test-only bridge. Reserve a separate channel so console capture and failed
// subprocess diagnostics never contain the billing response.
const { spawnSync } = require('node:child_process');
const path = require('node:path');

module.exports = function nativeBilling(payload) {
  const child = spawnSync('python', ['-m', 'tech_spend_command_center.billing', '--result-fd', '3'], {
    cwd: path.resolve(__dirname, '../pipeline/vendor'),
    input: JSON.stringify(payload),
    maxBuffer: 32 * 1024 * 1024,
    stdio: ['pipe', 'pipe', 'pipe', 'pipe'],
    encoding: 'utf8',
  });
  if (child.error || child.stdout || child.stderr || !child.output?.[3]) {
    throw new Error('Native billing process failed or wrote to the console.');
  }
  let response;
  try {
    response = JSON.parse(child.output[3]);
  } catch {
    throw new Error('Invalid native billing response.');
  }
  if (child.status === 2 && typeof response?.error === 'string') {
    throw new Error(response.error);
  }
  if (child.status !== 0) throw new Error('Native billing failed.');
  return response;
};
