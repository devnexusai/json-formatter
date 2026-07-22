// Electron main process — expose formatting over IPC to the renderer.
const { app, BrowserWindow, ipcMain } = require('electron');
const { format, safeParse, repair } = require('@devnexus/json-formatter');

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 600,
    webPreferences: { preload: `${__dirname}/preload.js` },
  });
  win.loadFile('index.html');
}

// Renderer calls: window.jsonApi.format(text)
ipcMain.handle('json:format', (_evt, text) => {
  const parsed = safeParse(text);
  if (parsed.ok) return { ok: true, output: format(parsed.value, { indent: 2, sortKeys: true }) };
  // Offer an auto-repaired suggestion alongside the error.
  return { ok: false, error: parsed.error, repaired: repair(text, { indent: 2 }) };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => process.platform !== 'darwin' && app.quit());
