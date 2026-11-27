import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const apiDir = process.env.BACKEND_DIR
  ? resolve(process.env.BACKEND_DIR)
  : resolve(import.meta.dirname, '../../backend');
const accountScript = resolve(apiDir, 'scripts/e2e-account.ts');

/** After the browser tests: switch the test account off and end its sessions. */
export default function globalTeardown() {
  if (!existsSync(accountScript) || process.env.E2E_NO_DB === '1') return;
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/e2e-account.ts', 'disable'], {
    cwd: apiDir,
    stdio: ['ignore', 'ignore', 'inherit'],
  });
}
