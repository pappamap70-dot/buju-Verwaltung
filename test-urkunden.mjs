import { _electron as electron } from 'playwright-core';
import path from 'path';
import { fileURLToPath } from 'url';

const APP_DIR = 'C:\\dev\\buju2';
const electronBin = path.join(APP_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');

const app = await electron.launch({ executablePath: electronBin, args: [APP_DIR], timeout: 30_000 });
const page = await app.firstWindow();
await page.waitForLoadState('domcontentloaded');
await new Promise(r => setTimeout(r, 2000));

// Switch to Urkunden tab
await page.evaluate(() => switchTab('urkunden'));
await new Promise(r => setTimeout(r, 600));

// Open the A4 Feineinstellung details
await page.evaluate(() => {
  const det = document.querySelector('#posTableA4')?.closest('details');
  if (det) det.open = true;
});
await new Promise(r => setTimeout(r, 300));

// Read initial X value for 'name' field in A4
const initial = await page.evaluate(() => {
  const inp = document.querySelector('.urk-pos[data-format="a4"][data-field="name"][data-axis="x"]');
  return inp ? inp.value : 'NOT FOUND';
});
console.log('Initial name.x value:', initial);

// Type a new value
const newVal = '123.5';
await page.evaluate((v) => {
  const inp = document.querySelector('.urk-pos[data-format="a4"][data-field="name"][data-axis="x"]');
  if (!inp) { console.log('INPUT NOT FOUND'); return; }
  inp.value = v;
  inp.dispatchEvent(new Event('change', { bubbles: true }));
  inp.dispatchEvent(new Event('input', { bubbles: true }));
}, newVal);
await new Promise(r => setTimeout(r, 200));

// Read value directly from DOM
const domAfterType = await page.evaluate(() => {
  const inp = document.querySelector('.urk-pos[data-format="a4"][data-field="name"][data-axis="x"]');
  return inp ? inp.value : 'NOT FOUND';
});
console.log('DOM value after typing:', domAfterType);

// Read what data model has
const dataModelAfterType = await page.evaluate(() => window.data?.urkundenPosA4?.name?.x ?? 'UNDEFINED');
console.log('data.urkundenPosA4.name.x after typing (before save):', dataModelAfterType);

// Click "Alle Positionen speichern"
await page.evaluate(() => saveUrkundenPositions());
await new Promise(r => setTimeout(r, 300));

// Read data model after save
const dataModelAfterSave = await page.evaluate(() => window.data?.urkundenPosA4?.name?.x ?? 'UNDEFINED');
console.log('data.urkundenPosA4.name.x AFTER save:', dataModelAfterSave);

// Now switch away and back (simulates re-init)
await page.evaluate(() => switchTab('schueler'));
await new Promise(r => setTimeout(r, 200));
await page.evaluate(() => switchTab('urkunden'));
await new Promise(r => setTimeout(r, 600));
await page.evaluate(() => { const det = document.querySelector('#posTableA4')?.closest('details'); if (det) det.open = true; });
await new Promise(r => setTimeout(r, 200));

const afterReinit = await page.evaluate(() => {
  const inp = document.querySelector('.urk-pos[data-format="a4"][data-field="name"][data-axis="x"]');
  return inp ? inp.value : 'NOT FOUND';
});
console.log('Value after tab switch + re-init:', afterReinit);

// --- Also test: does syncPosToTable overwrite typed values? ---
// Type again, then simulate a drag completion
await page.evaluate(() => {
  const inp = document.querySelector('.urk-pos[data-format="a4"][data-field="name"][data-axis="x"]');
  if (inp) inp.value = '99.9';
});
// Now call syncPosToTable directly
await page.evaluate(() => syncPosToTable('a4'));
const afterSync = await page.evaluate(() => {
  const inp = document.querySelector('.urk-pos[data-format="a4"][data-field="name"][data-axis="x"]');
  return inp ? inp.value : 'NOT FOUND';
});
console.log('Value after syncPosToTable (simulates drag end):', afterSync, '← should this be 123.5 (saved) not 99.9?');

await app.close();
