# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Electron desktop app for managing "Bundesjugendspiele" (German federal youth games) at Gemeinschaftsschule BVO Schwanau. Teachers run the app on a laptop; students submit results from phones/tablets via a local Express HTTP server (LAN only).

## Commands

```powershell
# Run in dev (no build needed)
npm start                      # npx electron .

# Build portable .exe + ZIP
.\build.ps1                    # Output: dist\BJS-Verwaltung-win32-x64\BJS-Verwaltung.exe

# Ad-hoc Playwright tests (must have npm start NOT running)
node --experimental-vm-modules test-urkunden.mjs
node --experimental-vm-modules test-urkunden2.mjs
```

The build uses `@electron/packager` (NOT `electron-builder` — electron-builder fails on Windows without Developer Mode due to symlink issues in the winCodeSign package).

**Before rebuilding**: close all running BJS-Verwaltung.exe instances — they lock `app.asar`.

## Architecture

### Files

| File | Role |
|---|---|
| `bundesjugendspiele_fixes.html` | Entire teacher UI (~3600 lines, single-page app) |
| `main.js` | Electron main process, IPC handlers, server lifecycle |
| `preload.js` | contextBridge — exposes `window.electronAPI` to renderer |
| `server.js` | Express server (port 8080): serves student app, REST API |
| `build.ps1` | PowerShell build script → portable dir + ZIP |

### Data flow

```
Teacher app (file://)
  └─ saveData()  →  localStorage["bjsData"]
                 →  window.electronAPI.updateData()  →  IPC  →  server.updateData()

Student (http://[IP]:8080)
  └─ POST /api/submit  →  server stores serverResults
                       →  onResultsUpdate callback
                       →  mainWindow.webContents.send("results-update", results)
                       →  ipcRenderer.on("results-update")
                       →  _mergeLiveResults()  →  data.results  →  saveData()
```

Fallback: renderer polls `http://localhost:8080/api/results` every 5 s (CORS enabled on server for `file://` origin).

### IPC channels

| Channel | Direction | Handler |
|---|---|---|
| `start-server` | invoke/handle | starts Express, returns `{ok, port, ip, url, qrDataUrl, firewallOk}` |
| `stop-server` | invoke/handle | stops Express, removes firewall rule |
| `update-data` | invoke/handle | pushes updated teacher data to server cache |
| `results-update` | send/on (push) | main → renderer when a student submits |

### Teacher UI tabs

Tabs array: `['schueler','riegen','listen','netzwerk','eingabe','auswertung','urkunden','einstellungen']`

- **schueler** – CSV import, student list
- **riegen** – group management
- **netzwerk** – server start/stop, QR code, live results matrix
- **eingabe** – manual result entry (teacher-side)
- **auswertung** – DLV points calculation, ranking
- **urkunden** – PDF certificate generation (jsPDF), visual position editor

### Key implementation details

**localStorage**: All data persisted under key `bjsData`. `loadData()` / `saveData()` handle serialization. `loadData()` resets Urkunden positions that are at `(0,0)` or outside page bounds back to `DEFAULT_POS_A4` / `DEFAULT_POS_A5` defaults.

**Student app**: Generated dynamically as a template literal in `server.js::buildStudentHTML()`. Regex backslashes must be doubled inside the template literal (`\\d` renders as `\d` in the served HTML). The app embeds the current `appData` as JSON and POSTs to `/api/submit`.

**Urkunden position editor**: `buildPosTable()` generates inputs with `onchange="updatePosFromInput(this)"`. `updatePosFromInput()` immediately updates the data model and moves the drag handle in the visual editor. `syncPosToTable()` goes data→DOM (called after drag-end). `saveUrkundenPositions()` reads DOM → data → `saveData()`.

**Electron security**: `contextIsolation: true`, `nodeIntegration: false`, `webSecurity: true`. All Node.js access goes through `preload.js` contextBridge. Never set `webSecurity: false`.

**Firewall**: `netsh advfirewall firewall add/delete rule` called on server start/stop. Requires the app to run as Administrator (set in `package.json` build config via `requestedExecutionLevel: requireAdministrator`).

**DLV scoring**: `calcSprintPunkte()`, `calcSprungPunkte()`, `calcWurfPunkte()`, `calcLaufPunkte()` — formulas from the official DLV tables, constants in the `DLV` object near the top of `bundesjugendspiele_fixes.html`.

**Langstrecke input format**: `mm:ss` (e.g. `3:45`) or plain seconds (e.g. `225`). Comma is auto-converted to period. `saveAll()` in the student app flushes DOM inputs before sending to catch values where `onchange` hasn't fired yet.
