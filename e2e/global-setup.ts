import { execFileSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

const apiDir = process.env.BACKEND_DIR
  ? resolve(process.env.BACKEND_DIR)
  : resolve(import.meta.dirname, '../../backend');
const accountScript = resolve(apiDir, 'scripts/e2e-account.ts');
export const E2E_ADMIN_EMAIL = 'e2e-browser-tests@example.invalid';

/**
 * Enable a dedicated test account when the full admin API is present.
 *
 * This tracking-only API does not yet include account-management endpoints,
 * so admin sign-in tests are skipped until that feature is implemented.
 */
export default function globalSetup() {
  if (!existsSync(resolve(apiDir, '.env'))) {
    console.warn(
      '\n⚠ Backend/.env was not found: configure a PostgreSQL connection before running browser tests.\n',
    );
    return;
  }
  // E2E_NO_DB=1: run the browser tests without the test account, so nothing
  // is written to the database (e.g. before a pending migration has been
  // applied). Real sign-in tests skip; public tracking tests still READ the
  // sample shipments through the dev server.
  if (process.env.E2E_NO_DB === '1') {
    console.warn(
      '\n⚠ E2E_NO_DB=1: the test account is not switched on; real sign-in tests skip.\n',
    );
    return;
  }
  if (!existsSync(accountScript)) {
    console.warn(
      '\n⚠ Backend/scripts/e2e-account.ts is not present: admin sign-in browser tests are skipped because this API currently supports tracking only.\n',
    );
    return;
  }
  const password = randomBytes(32).toString('base64url');
  execFileSync(process.execPath, ['--import', 'tsx', 'scripts/e2e-account.ts', 'enable'], {
    cwd: apiDir,
    env: { ...process.env, E2E_ADMIN_PASSWORD: password },
    stdio: ['ignore', 'ignore', 'inherit'],
  });
  process.env.E2E_ADMIN_EMAIL = E2E_ADMIN_EMAIL;
  process.env.E2E_ADMIN_PASSWORD = password;
}
