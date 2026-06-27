'use strict';

const express = require('express');
const os = require('os');
const http = require('http');
const { exec } = require('child_process');
const qrcode = require('qrcode');

const SERVER_PORT = 8080;
const FIREWALL_RULE_NAME = `BJS_Verwaltung_${SERVER_PORT}`;

function getLocalIP() {
  const nets = os.networkInterfaces();
  for (const ifaces of Object.values(nets)) {
    for (const iface of ifaces) {
      if (iface.family === 'IPv4' && !iface.internal) {
        return iface.address;
      }
    }
  }
  return '127.0.0.1';
}

function runCmd(cmd) {
  return new Promise((resolve) => exec(cmd, (err, stdout, stderr) => resolve({ err, stdout, stderr })));
}

async function addFirewallRule() {
  const res = await runCmd(
    `netsh advfirewall firewall add rule name="${FIREWALL_RULE_NAME}" dir=in action=allow protocol=TCP localport=${SERVER_PORT} profile=any`
  );
  return !res.err;
}

async function removeFirewallRule() {
  await runCmd(`netsh advfirewall firewall delete rule name="${FIREWALL_RULE_NAME}"`);
}

// ===== Student-App HTML (served to tablets/phones) =====
function buildStudentHTML(appData) {
  const embeddedJson = JSON.stringify(appData).replace(/<\/script>/gi, '<\\/script>');
  return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>BJS Ergebniserfassung</title>
<style>
@import url('https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap');
:root{
  --bordeaux:#7a2532;--bordeaux-deep:#5a1a25;--bordeaux-ink:#3d1118;
  --terra:#c47a3a;--terra-deep:#a8632a;--salmon-soft:#f4cdc1;
  --cream:#f5f0eb;--paper:#fbf8f4;
  --bg:var(--cream);--card:#fff;
  --primary:var(--bordeaux);--primary-dark:var(--bordeaux-deep);
  --primary-tint:#faecee;--accent:var(--terra);
  --text:#261216;--text-mid:#6b5a5c;--text-light:#9a8a8c;
  --line:#ede4dc;--line-strong:#d9ccc1;
  --danger:#b8342c;--success:#4b6b3e;--success-light:#e6ede0;
  --radius:10px;--radius-sm:6px;
  --shadow:0 1px 2px rgba(58,20,28,0.04),0 4px 16px -6px rgba(58,20,28,0.08);
  --ease:cubic-bezier(.2,.7,.3,1);
}
*{margin:0;padding:0;box-sizing:border-box;}
*::selection{background:var(--salmon-soft);color:var(--bordeaux-ink);}
html,body{background:var(--bg);}
body{font-family:'Barlow Condensed',sans-serif;color:var(--text);min-height:100vh;
  line-height:1.45;-webkit-font-smoothing:antialiased;
  background:radial-gradient(700px 280px at 100% -120px,rgba(196,122,58,0.10),transparent 60%),
             radial-gradient(600px 240px at -10% 0%,rgba(122,37,50,0.06),transparent 60%),var(--bg);}
.header{position:relative;overflow:hidden;
  background:linear-gradient(135deg,var(--bordeaux-deep) 0%,var(--bordeaux) 55%,#8a2e3c 100%);
  color:#fff;padding:16px 22px;display:flex;align-items:center;justify-content:space-between;gap:16px;
  box-shadow:0 1px 0 rgba(0,0,0,0.08),0 8px 24px -10px rgba(58,20,28,0.4);}
.header::before{content:"";position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(320px 180px at 100% 120%,rgba(232,160,144,0.32),transparent 60%),
             radial-gradient(240px 160px at 18% -40%,rgba(196,122,58,0.22),transparent 60%);}
.header>*{position:relative;z-index:1;}
.header .brand{display:flex;align-items:center;gap:12px;min-width:0;}
.header .crest{width:38px;height:38px;border-radius:10px;flex-shrink:0;
  background:linear-gradient(140deg,#fff 0%,var(--salmon-soft) 100%);
  color:var(--bordeaux-deep);display:grid;place-items:center;
  font-size:.85em;font-weight:700;letter-spacing:-.3px;
  box-shadow:inset 0 -2px 0 rgba(122,37,50,0.15),0 4px 12px -4px rgba(0,0,0,0.25);}
.header h1{font-size:1.4em;font-weight:700;letter-spacing:-.3px;line-height:1.1;}
.header .sub{font-size:.74em;opacity:.78;margin-top:3px;text-transform:uppercase;letter-spacing:1.2px;font-weight:500;}
.net-badge{display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,0.15);
  border:1px solid rgba(255,255,255,0.25);border-radius:999px;padding:5px 12px;font-size:.78em;font-weight:600;}
.net-dot{width:8px;height:8px;border-radius:50%;background:#4ade80;animation:pulse 2s infinite;}
@keyframes pulse{0%,100%{opacity:1}50%{opacity:.5}}
.status-bar{background:#fff;border-bottom:1px solid var(--line);
  padding:10px 22px;font-size:.85em;color:var(--text-mid);
  display:flex;gap:18px;flex-wrap:wrap;align-items:center;}
.status-bar strong{color:var(--bordeaux-deep);font-weight:600;}
.card{background:var(--card);border:1px solid var(--line);border-radius:var(--radius);
  padding:18px;margin:14px;box-shadow:var(--shadow);}
.card h2{font-size:1.05em;font-weight:700;margin-bottom:12px;color:var(--bordeaux-ink);
  display:flex;align-items:center;gap:9px;letter-spacing:-.2px;}
.card h2::before{content:"";width:4px;height:16px;border-radius:2px;
  background:linear-gradient(to bottom,var(--primary),var(--accent));}
.btn{padding:9px 16px;border:1px solid transparent;border-radius:var(--radius-sm);
  font-family:inherit;font-size:.95em;font-weight:600;letter-spacing:.2px;
  cursor:pointer;display:inline-flex;align-items:center;gap:7px;white-space:nowrap;user-select:none;
  transition:transform .08s var(--ease),background .15s,box-shadow .15s,border-color .15s,color .15s;}
.btn:active{transform:translateY(1px);}
.btn-primary{background:var(--primary);color:#fff;border-color:var(--primary-dark);
  box-shadow:0 1px 0 rgba(255,255,255,0.15) inset,0 1px 2px rgba(58,20,28,0.12);}
.btn-primary:hover{background:var(--primary-dark);}
.btn-accent{background:var(--accent);color:#fff;border-color:var(--terra-deep);
  box-shadow:0 1px 0 rgba(255,255,255,0.18) inset,0 1px 2px rgba(168,99,42,0.18);}
.btn-accent:hover{background:var(--terra-deep);}
.btn-outline{background:#fff;border:1px solid var(--line-strong);color:var(--text-mid);box-shadow:0 1px 2px rgba(58,20,28,0.04);}
.btn-outline:hover{border-color:var(--primary);color:var(--primary);background:var(--primary-tint);}
.btn-sm{padding:6px 12px;font-size:.85em;}
input,select{font-family:inherit;font-size:.98em;padding:9px 12px;border:1px solid var(--line-strong);
  border-radius:var(--radius-sm);background:#fff;color:var(--text);width:100%;
  transition:border-color .15s,box-shadow .15s;}
input:focus,select:focus{outline:none;border-color:var(--primary);box-shadow:0 0 0 3px rgba(122,37,50,0.18);}
label{display:block;font-weight:600;font-size:.78em;margin-bottom:5px;color:var(--text-mid);
  text-transform:uppercase;letter-spacing:.6px;}
.toolbar{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end;margin-bottom:12px;}
.toolbar .spacer{flex:1;}
table{width:100%;border-collapse:separate;border-spacing:0;font-size:.95em;}
th{background:var(--cream);color:var(--bordeaux-deep);font-weight:600;text-align:left;
  padding:11px 10px;font-size:.74em;text-transform:uppercase;letter-spacing:.7px;
  border-bottom:1px solid var(--line-strong);position:sticky;top:0;z-index:10;}
td{padding:9px 10px;border-bottom:1px solid var(--line);font-size:.98em;vertical-align:middle;}
tbody tr:hover td{background:var(--cream);}
tbody tr:last-child td{border-bottom:none;}
.result-input{width:96px;text-align:center;font-family:'JetBrains Mono',monospace;
  padding:10px 8px;font-size:1.1em;font-weight:500;border-radius:var(--radius-sm);background:var(--paper);}
.result-input:focus{background:#fff;border-color:var(--primary);box-shadow:0 0 0 3px rgba(122,37,50,0.18);}
.badge{display:inline-block;padding:3px 9px;border-radius:999px;font-size:.76em;font-weight:600;letter-spacing:.3px;border:1px solid transparent;}
.badge-m{background:#eaf1f7;color:#2a5a7c;border-color:#cfdde8;}
.badge-w{background:#fbe7e1;color:#963a2a;border-color:#f3c9bd;}
.info-box{padding:11px 14px;border-radius:var(--radius-sm);font-size:.92em;margin-bottom:12px;
  background:#e6eef3;border:1px solid #d2e0e8;border-left:3px solid #3b6f8a;color:#2a4a5c;line-height:1.5;}
.info-box.success{background:var(--success-light);border-color:#cfd9c5;border-left-color:var(--success);color:#3a5230;}
.saved-indicator{position:fixed;bottom:24px;right:24px;background:var(--primary);color:#fff;
  padding:11px 22px;border-radius:999px;box-shadow:0 8px 24px -6px rgba(58,20,28,0.35);
  font-weight:600;font-size:.95em;opacity:0;transform:translateY(8px);
  transition:opacity .25s,transform .25s;pointer-events:none;z-index:999;}
.saved-indicator.show{opacity:1;transform:translateY(0);}
.saved-indicator.error{background:var(--danger);}
select{appearance:none;padding-right:32px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath fill='none' stroke='%237a2532' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' d='M1 1l5 5 5-5'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 12px center;}
@media(max-width:600px){
  .result-input{width:72px;padding:8px 4px;font-size:1em;}
  td,th{padding:6px 5px;font-size:.85em;}
  .header{padding:12px 14px;}
  .header h1{font-size:1.1em;}
  .card{margin:10px;padding:14px;}
}
</style>
</head>
<body>
<div class="header">
  <div class="brand">
    <div class="crest" aria-hidden="true">BVO</div>
    <div>
      <h1>BJS Ergebniserfassung</h1>
      <div class="sub">Station · BVO Schwanau · Bundesjugendspiele</div>
    </div>
  </div>
  <div class="net-badge"><span class="net-dot"></span> Live-Übertragung</div>
</div>
<div class="status-bar"><span id="statusInfo">Lade...</span></div>
<div class="card">
  <div class="toolbar">
    <div><label>Riege</label><select id="selRiege" onchange="saveAll();renderEntry()" style="width:auto;min-width:140px;"></select></div>
    <div><label>Ansicht</label><select id="selMode" onchange="renderEntry()" style="width:auto;min-width:160px;">
      <option value="all">Alle Disziplinen</option>
      <option value="sprint">Nur Sprint</option>
      <option value="weitsprung">Nur Weitsprung</option>
      <option value="wurf">Nur Wurf/Stoß</option>
      <option value="langstrecke">Nur Langstrecke</option>
    </select></div>
    <div class="spacer"></div>
    <button class="btn btn-primary btn-sm" onclick="saveAll()">&#128190; Speichern</button>
  </div>
</div>
<div class="card" style="padding:8px;">
  <div style="overflow-x:auto;"><table><thead id="entryHead"></thead><tbody id="entryBody"></tbody></table></div>
  <div class="toolbar" style="margin-top:12px;">
    <button class="btn btn-primary" onclick="saveAll()">&#128190; Speichern &amp; Senden</button>
    <div class="spacer"></div>
    <span style="font-size:.8em;color:var(--text-light);" id="entryCount"></span>
  </div>
</div>
<div class="saved-indicator" id="savedMsg">&#10003; Gespeichert</div>
<script>
const appData = ${embeddedJson};
var erfasser = '';
var pendingSave = null;

function getDz(s) {
  var yr = appData.settings.year || 2026;
  var gj = s.geburtsjahr || (s.geburtsdatum ? parseInt(String(s.geburtsdatum).substring(0,4)) : 2012);
  var alter = Math.min(17, Math.max(8, yr - gj));
  var d = null;
  if (appData.disziplinen) { d = appData.disziplinen[alter] || appData.disziplinen[String(alter)]; }
  if (!d) d = {sprint_m:50,sprint_w:50,lauf_m:800,lauf_w:800,wurf_m:'ball80',wurf_w:'ball80'};
  var sp = s.geschlecht==='w' ? (d.sprint_w||d.sprint||50) : (d.sprint_m||d.sprint||50);
  var wt = s.geschlecht==='w' ? (d.wurf_w||d.wurf||'ball80') : (d.wurf_m||d.wurf||'ball200');
  var wLabels = {kugel:'Kugel',ball200:'200g',ball80:'80g'};
  return {
    sprint: sp+'m',
    lauf: ((s.geschlecht==='w' ? d.lauf_w : d.lauf_m)||800)+'m',
    wurf: wLabels[wt]||wt
  };
}

function renderEntry() {
  var riegeName = document.getElementById('selRiege').value;
  var mode = document.getElementById('selMode').value;
  var thead = document.getElementById('entryHead');
  var tbody = document.getElementById('entryBody');
  if (!riegeName || !appData.riegen[riegeName]) return;
  var ids = appData.riegen[riegeName];
  var students = ids.map(function(id){return appData.schueler.find(function(s){return s.id===id;});}).filter(Boolean)
    .sort(function(a,b){return a.nachname.localeCompare(b.nachname);});
  var headerCols = '<th style="width:30px;">Nr</th><th>Name</th>';
  var fields = [];
  if (mode==='all'||mode==='sprint'){headerCols+='<th>Sprint (s)</th>';fields.push('sprint');}
  if (mode==='all'||mode==='weitsprung'){headerCols+='<th>Sprung (m)</th>';fields.push('weitsprung');}
  if (mode==='all'||mode==='wurf'){headerCols+='<th>Wurf (m)</th>';fields.push('wurf');}
  if (mode==='all'||mode==='langstrecke'){headerCols+='<th>Lauf (s/mm:ss)</th>';fields.push('langstrecke');}
  thead.innerHTML = '<tr>'+headerCols+'</tr>';
  tbody.innerHTML = '';
  students.forEach(function(s,i) {
    var r = appData.results[s.id] || {};
    var dz = getDz(s);
    var gB = '<span class="badge badge-'+s.geschlecht+'">'+s.geschlecht+'</span>';
    var dzTag = '<span style="background:#eee;color:#333;padding:1px 5px;border-radius:4px;font-size:.72em;margin-left:4px;">'+dz.sprint+' | '+dz.wurf+' | '+dz.lauf+'</span>';
    var cells = '<td>'+(i+1)+'</td><td><strong>'+s.nachname+'</strong> '+s.vorname+' '+gB+' '+dzTag+'</td>';
    fields.forEach(function(f) {
      var val = r[f] || '';
      if (f==='langstrecke'&&val&&!String(val).includes(':')) {
        var n=parseFloat(val);
        if(n>=60){var mm=Math.floor(n/60);var ss=Math.round(n%60);val=mm+':'+String(ss).padStart(2,'0');}
      }
      cells += '<td><input class="result-input" type="text" value="'+val+'" data-id="'+s.id+'" data-field="'+f+'" onchange="onResultChange(this)" oninput="scheduleSave()" placeholder="—"></td>';
    });
    tbody.innerHTML += '<tr>'+cells+'</tr>';
  });
  document.getElementById('entryCount').textContent = students.length+' Schüler';
}

function onResultChange(input) {
  var id = input.dataset.id;
  var field = input.dataset.field;
  var rawVal = input.value.trim().replace(',', '.');
  if (!appData.results[id]) appData.results[id] = {};
  if (!rawVal) { delete appData.results[id][field]; return; }
  var num = null;
  if (/^\\d+:\\d{1,2}$/.test(rawVal)) {
    var parts = rawVal.split(':');
    num = parseInt(parts[0])*60 + parseFloat(parts[1]);
  } else {
    num = parseFloat(rawVal);
  }
  if (!isNaN(num) && num > 0) appData.results[id][field] = num;
}

function scheduleSave() {
  clearTimeout(pendingSave);
  pendingSave = setTimeout(saveAll, 1500);
}

function saveAll() {
  clearTimeout(pendingSave);
  // Flush inputs whose onchange hasn't fired yet (e.g. user typed then tapped button directly)
  document.querySelectorAll('.result-input').forEach(function(inp) {
    if (inp.value.trim()) onResultChange(inp);
  });
  var riegeName = document.getElementById('selRiege').value;
  var resultsToSend = {};
  var ids = appData.riegen[riegeName] || [];
  ids.forEach(function(id) {
    if (appData.results[id] && Object.keys(appData.results[id]).length > 0) {
      resultsToSend[id] = appData.results[id];
    }
  });

  fetch('/api/submit', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({ results: resultsToSend, erfasser: erfasser, riege: riegeName })
  })
  .then(function(r){ return r.json(); })
  .then(function(){ showMsg('Übermittelt ✓', false); })
  .catch(function(){ showMsg('Fehler beim Senden!', true); });
}

function showMsg(m, isError) {
  var el = document.getElementById('savedMsg');
  el.textContent = m;
  el.className = 'saved-indicator show' + (isError ? ' error' : '');
  setTimeout(function(){ el.classList.remove('show'); }, 2000);
}

function init() {
  erfasser = prompt('Wer gibt die Ergebnisse ein?\\n(Name wird übertragen)', '') || 'Unbekannt';
  var sel = document.getElementById('selRiege');
  Object.keys(appData.riegen).sort().forEach(function(k) {
    sel.innerHTML += '<option value="'+k+'">'+k+' ('+appData.riegen[k].length+')</option>';
  });
  document.getElementById('statusInfo').textContent =
    appData.schueler.length+' Schüler  |  '+Object.keys(appData.riegen).length+' Riegen  |  Erfasser: '+erfasser;
  renderEntry();
}
init();
</script>
</body>
</html>`;
}

// ===== Server management =====
async function startServer(initialData, onResultsUpdate) {
  const app = express();
  app.use(express.json({ limit: '5mb' }));
  // CORS – allows Electron renderer (file://) to poll /api/results
  app.use((_req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Content-Type');
    next();
  });

  let currentData = JSON.parse(JSON.stringify(initialData));
  let serverResults = JSON.parse(JSON.stringify(initialData.results || {}));

  // Serve student entry app
  app.get('/', (_req, res) => {
    const merged = Object.assign({}, currentData, { results: serverResults });
    res.send(buildStudentHTML(merged));
  });

  // Student submits results
  app.post('/api/submit', (req, res) => {
    const { results, erfasser, riege } = req.body || {};
    if (results && typeof results === 'object') {
      Object.assign(serverResults, results);
      onResultsUpdate(JSON.parse(JSON.stringify(serverResults)));
    }
    res.json({ ok: true, count: Object.keys(serverResults).length });
  });

  // Teacher polls results
  app.get('/api/results', (_req, res) => {
    res.json({ results: serverResults });
  });

  // Teacher updates data (called when saveData() runs in teacher app)
  app.post('/api/update', (req, res) => {
    const { data } = req.body || {};
    if (data) {
      currentData = JSON.parse(JSON.stringify(data));
      // Merge existing server results back in
      serverResults = Object.assign({}, currentData.results || {}, serverResults);
      currentData.results = serverResults;
    }
    res.json({ ok: true });
  });

  const httpServer = http.createServer(app);

  await new Promise((resolve, reject) => {
    httpServer.listen(SERVER_PORT, '0.0.0.0', (err) => {
      if (err) reject(err); else resolve();
    });
    httpServer.on('error', reject);
  });

  const ip = getLocalIP();
  const url = `http://${ip}:${SERVER_PORT}`;
  const firewallOk = await addFirewallRule();
  const qrDataUrl = await qrcode.toDataURL(url, { width: 220, margin: 2 });

  return {
    port: SERVER_PORT,
    ip,
    url,
    qrDataUrl,
    firewallOk,
    updateData(newData) {
      currentData = JSON.parse(JSON.stringify(newData));
      serverResults = Object.assign({}, currentData.results || {}, serverResults);
      currentData.results = serverResults;
    },
    getResults() {
      return JSON.parse(JSON.stringify(serverResults));
    },
    stop() {
      return Promise.all([
        new Promise((resolve) => httpServer.close(resolve)),
        removeFirewallRule()
      ]);
    }
  };
}

module.exports = { startServer };
