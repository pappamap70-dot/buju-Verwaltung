const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  startServer: (data) => ipcRenderer.invoke('start-server', data),
  stopServer: () => ipcRenderer.invoke('stop-server'),
  updateData: (data) => ipcRenderer.invoke('update-data', data),
  onResultsUpdate: (callback) => {
    ipcRenderer.on('results-update', (_event, results) => callback(results));
  },
  removeResultsListener: () => {
    ipcRenderer.removeAllListeners('results-update');
  }
});
