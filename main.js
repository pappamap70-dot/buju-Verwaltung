'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const fs   = require('fs');

let mainWindow = null;
let serverInstance = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true
    },
    title: 'BJS Verwaltung – Bundesjugendspiele',
    ...(fs.existsSync(path.join(__dirname, 'assets', 'icon.ico')) && {
      icon: path.join(__dirname, 'assets', 'icon.ico')
    })
  });

  mainWindow.loadFile('bundesjugendspiele_fixes.html');

  mainWindow.on('closed', () => { mainWindow = null; });
}

// Start Express server
ipcMain.handle('start-server', async (_event, initialData) => {
  if (serverInstance) {
    return { ok: false, error: 'Server läuft bereits.' };
  }
  try {
    const { startServer } = require('./server.js');
    serverInstance = await startServer(initialData, (results) => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send('results-update', results);
      }
    });
    return {
      ok: true,
      port: serverInstance.port,
      ip: serverInstance.ip,
      url: serverInstance.url,
      qrDataUrl: serverInstance.qrDataUrl,
      firewallOk: serverInstance.firewallOk
    };
  } catch (e) {
    serverInstance = null;
    return { ok: false, error: e.message };
  }
});

// Stop server
ipcMain.handle('stop-server', async () => {
  if (!serverInstance) return { ok: true };
  try {
    await serverInstance.stop();
    serverInstance = null;
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
});

// Teacher app saves data → push to server
ipcMain.handle('update-data', (_event, data) => {
  if (serverInstance) {
    serverInstance.updateData(data);
  }
  return { ok: true };
});

app.whenReady().then(createWindow);

app.on('window-all-closed', async () => {
  if (serverInstance) {
    try { await serverInstance.stop(); } catch (_) {}
    serverInstance = null;
  }
  app.quit();
});

app.on('activate', () => {
  if (mainWindow === null) createWindow();
});
