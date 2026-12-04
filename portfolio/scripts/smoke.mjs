// Smoke test against a running preview: `bun run preview` then `node scripts/smoke.mjs [url] [shotDir]`.
// Set CHROME_PATH to use an already-installed Chromium.
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const url = process.argv[2] ?? 'http://localhost:4317/';
const shots = process.argv[3] ?? 'smoke-shots';
mkdirSync(shots, { recursive: true });

const results = [];
const check = (name, ok, detail = '') => { results.push({ name, ok, detail }); };

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });

const shadow = (fn) => `(() => { const r = document.querySelector('ng-rbac-lab')?.shadowRoot; return (${fn})(r); })()`;

async function run(label, viewport, extra = {}) {
  const auto = label !== 'reduced'; // guided auto-demos are skipped under reduced motion
  const page = await browser.newPage({ viewport, ...extra });
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

  await page.goto(url, { waitUntil: 'networkidle' });
  await page.waitForTimeout(2800); // particle intro
  await page.screenshot({ path: `${shots}/${label}-1-hero.png` });
  check(`${label}: hero canvas present`, (await page.locator('.bg-canvas canvas').count()) === 1);

  const scrollTo = async (sel) => {
    await page.locator(sel).scrollIntoViewIfNeeded();
    await page.waitForTimeout(800);
  };
  const order = await page.$$eval('section.chapter', (s) => s.map((x) => x.id).filter(Boolean));
  check(`${label}: newest experience first`, order.slice(0, 4).join(',') === 'panacea,apptunix,airtel,chitkara', order.join(','));

  // --- Offline lab: auto demo should run the whole flow, then hand over ---
  await scrollTo('#lab-offline');
  if (auto) {
    await page.locator('#lab-offline .guide-status', { hasText: 'Synced' }).waitFor({ timeout: 20000 });
    const synced = await page.locator('#lab-offline .upload.done').count();
    check(`${label}: offline auto demo syncs`, synced >= 3, `${synced} on server`);
  }
  await page.locator('.net-toggle').click();
  if (!(await page.locator('.net-toggle.off').count())) await page.locator('.net-toggle').click();
  await page.getByRole('button', { name: '+ Capture visit' }).click();
  await page.getByRole('button', { name: '+ Capture visit' }).click();
  await page.waitForTimeout(500);
  const queued = await page.locator('.upload.pending').count();
  await page.screenshot({ path: `${shots}/${label}-2-offline-queued.png` });
  await page.locator('.net-toggle').click();
  await page.waitForTimeout(2000);
  const drained = await page.locator('.upload.pending').count();
  check(`${label}: offline manual fill + drain`, queued === 2 && drained === 0, `queued ${queued}, after ${drained}`);

  // --- Worker race: guided demo button runs both ---
  await scrollTo('#lab-race');
  await page.locator('#lab-race .guide').getByRole('button', { name: /Watch demo/ }).click();
  await page.locator('.race-result.worker').getByText(/ms total/).waitFor({ timeout: 30000 });
  const raceText = await page.locator('.race-results').innerText();
  check(`${label}: worker race demo runs both`, /main thread\s+\d+ms/.test(raceText), raceText.replace(/\s+/g, ' '));
  await page.screenshot({ path: `${shots}/${label}-3-race.png` });

  // --- Bundle diet: auto demo applies all four, visitor can untick ---
  await scrollTo('#lab-diet');
  if (auto) {
    await page.locator('#lab-diet .guide-status', { hasText: '10MB' }).waitFor({ timeout: 15000 });
  } else {
    for (const name of ['Code splitting', 'Tree shaking', 'Dependency cleanup', 'Asset optimisation']) await page.locator('.diet-step', { hasText: name }).click();
    await page.waitForTimeout(600);
  }
  const total = await page.locator('.diet-total .stat-value').innerText();
  await page.locator('.diet-step', { hasText: 'Asset optimisation' }).click();
  await page.waitForTimeout(600);
  const total2 = await page.locator('.diet-total .stat-value').innerText();
  check(`${label}: bundle diet → ~4MB, untick restores`, total === '4.1MB' && total2 === '5.4MB', `${total} → ${total2}`);
  await page.screenshot({ path: `${shots}/${label}-4-diet.png` });

  // --- Angular RBAC: guided demo, then visitor takes over ---
  await scrollTo('#lab-rbac');
  await page.waitForFunction(shadow('(r) => !!r?.querySelector(".lab")'), null, { timeout: 15000 });
  if (auto) {
    await page.waitForTimeout(2500);
    // On wide screens the panel enters view beside the bundle diet, so the demo may already be done:
    // accept "running" or the subscription log entries it leaves behind.
    const demoOn = await page.evaluate(shadow('(r) => r.querySelector(".status").textContent'));
    const logged = await page.evaluate(shadow('(r) => r.querySelectorAll(".log .sub").length'));
    check(`${label}: RBAC auto demo ran`, demoOn.includes('Auto demo') || logged >= 2, `${demoOn.trim()} · ${logged} log entries`);
    await page.screenshot({ path: `${shots}/${label}-5-rbac-demo.png` });
  }
  await page.evaluate(shadow('(r) => [...r.querySelectorAll(".roles button")].find((b) => b.textContent.includes("Area Manager")).click()'));
  await page.waitForTimeout(900);
  const menuBefore = await page.evaluate(shadow('(r) => r.querySelectorAll(".item").length'));
  await page.evaluate(shadow('(r) => r.querySelectorAll(".perm")[5].dispatchEvent(new MouseEvent("click", { bubbles: true }))'));
  await page.waitForTimeout(900);
  const menuAfter = await page.evaluate(shadow('(r) => r.querySelectorAll(".item").length'));
  const status = await page.evaluate(shadow('(r) => r.querySelector(".status").textContent'));
  check(`${label}: Angular element: take over + live menu`, menuAfter === menuBefore + 1 && !status.includes('Auto'), `${menuBefore} → ${menuAfter}; ${status.trim()}`);
  await page.screenshot({ path: `${shots}/${label}-6-rbac.png` });

  // --- Data grid: auto demo, then visitor search ---
  await scrollTo('#lab-grid');
  if (auto) {
    await page.waitForTimeout(1600);
    const q = await page.locator('.grid-search').inputValue();
    check(`${label}: grid auto demo types a search`, q.length > 0, `"${q}"`);
    await page.locator('#lab-grid .guide-status', { hasText: 'Your turn' }).waitFor({ timeout: 15000 });
  }
  await page.locator('.grid-search').fill('Pune');
  await page.waitForTimeout(600);
  const cells = await page.locator('.grid tbody tr td:nth-child(2)').allInnerTexts();
  check(`${label}: grid search filters`, cells.length > 0 && cells.every((c) => c === 'Pune'), `${cells.length} rows`);
  await page.screenshot({ path: `${shots}/${label}-7-grid.png` });

  // --- Airtel: globe + auto-playing time machine ---
  await scrollTo('#airtel');
  await page.waitForTimeout(3000);
  await page.screenshot({ path: `${shots}/${label}-8-airtel.png` });
  check(`${label}: globe lit all 14`, (await page.locator('.globe-list li.on').count()) === 14);

  await scrollTo('#lab-timemachine');
  const v0 = await page.locator('.tm-v').innerText();
  if (auto) {
    await page.waitForTimeout(4200);
    const v1 = await page.locator('.tm-v').innerText();
    check(`${label}: time machine autoplays`, v1 !== v0, `${v0} → ${v1}`);
  }
  await page.locator('.tm-ticks button', { hasText: 'v15' }).click();
  await page.waitForTimeout(600);
  const hint = await page.locator('.tm-hint').innerText();
  check(`${label}: time machine tap → v15 + paused`, (await page.locator('.tm-v').innerText()) === 'v15' && hint.startsWith('Paused'), hint);
  await page.screenshot({ path: `${shots}/${label}-9-timemachine.png` });

  // --- Skills: self-tour, focus takes over ---
  await scrollTo('#skills');
  if (auto) check(`${label}: skills tour running`, (await page.locator('.tour-hint').innerText()).includes('Touring'));
  await page.locator('.star', { hasText: 'Web Workers' }).focus();
  await page.waitForTimeout(2500);
  check(`${label}: skills receipts (stays on choice)`, (await page.locator('.receipts').innerText()).includes('Worker race'));
  await page.screenshot({ path: `${shots}/${label}-10-skills.png` });

  await scrollTo('#contact');
  await page.waitForTimeout(2200);
  const term = await page.locator('.terminal-body').innerText();
  check(`${label}: contact says 5 yrs`, term.includes('5 yrs'), '');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(`${label}: no horizontal overflow`, overflow <= 0, `${overflow}px`);
  check(`${label}: no console errors`, errors.length === 0, errors.slice(0, 3).join(' | '));
  await page.close();
}

for (const [label, vp, extra] of [
  ['desktop', { width: 1440, height: 900 }, {}],
  ['mobile', { width: 390, height: 844 }, { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
  ['reduced', { width: 1280, height: 800 }, { reducedMotion: 'reduce' }],
]) {
  try {
    await run(label, vp, extra);
  } catch (e) {
    check(`${label}: run completed`, false, e.message.split('\n')[0]);
  }
}
await browser.close();

for (const r of results) console.log(`${r.ok ? 'PASS' : 'FAIL'}  ${r.name}${r.detail ? `  — ${r.detail}` : ''}`);
process.exit(results.every((r) => r.ok) ? 0 : 1);
