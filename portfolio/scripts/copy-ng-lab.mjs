// Copies the Angular element bundle into the React host so both ship as one static site.
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const from = resolve('apps/ng-lab/dist');
const to = resolve('apps/host/public/ng-lab');
if (!existsSync(resolve(from, 'main.js'))) {
  console.error('ng-lab not built: apps/ng-lab/dist/main.js missing');
  process.exit(1);
}
rmSync(to, { recursive: true, force: true });
mkdirSync(to, { recursive: true });
cpSync(from, to, { recursive: true });
console.log('ng-lab copied →', to);
