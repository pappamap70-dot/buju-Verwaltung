import { _electron as electron } from 'playwright-core';
import path from 'path';
import { fileURLToPath } from 'url';

const SHOT = 'C:\\Users\\marku\\AppData\\Local\\Temp\\claude\\C--dev-buju2\\b5dcdd2a-894b-46db-8003-1a60d256a103\\scratchpad';
const APP_DIR = 'C:\\dev\\buju2';
const bin = path.join(APP_DIR, 'node_modules', 'electron', 'dist', 'electron.exe');

const app = await electron.launch({ executablePath: bin, args: [APP_DIR], timeout: 30_000 });
const page = await app.firstWindow();
await page.waitForLoadState('domcontentloaded');
await new Promise(r => setTimeout(r, 2000));

// Screenshot: Header (year visible?)
await page.screenshot({ path: `${SHOT}/header.png`, clip: { x: 0, y: 0, width: 1400, height: 65 } });

// Switch to Urkunden, open Feineinstellung A4
await page.evaluate(() => switchTab('urkunden'));
await new Promise(r => setTimeout(r, 800));
await page.evaluate(() => {
  document.querySelector('#posTableA4')?.closest('details')?.setAttribute('open','');
});
await new Promise(r => setTimeout(r, 400));
await page.screenshot({ path: `${SHOT}/urkunden-feineinst.png` });

// Print Testdruck and save the PDF somehow...
// Actually let's just read the datum position in the data
const posInfo = await page.evaluate(() => {
  return {
    a4_datum: data.urkundenPosA4?.datum,
    a5_datum: data.urkundenPosA5?.datum,
    a4_all: data.urkundenPosA4,
  };
});
console.log('A4 datum position:', JSON.stringify(posInfo.a4_datum));
console.log('A5 datum position:', JSON.stringify(posInfo.a5_datum));
console.log('\nAll A4 positions:');
Object.entries(posInfo.a4_all || {}).forEach(([k,v]) => console.log(`  ${k}: x=${v.x} y=${v.y} size=${v.size}`));

await app.close();
