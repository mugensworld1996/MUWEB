const { app, BrowserWindow, ipcMain } = require('electron');
let host, win;
app.whenReady().then(async () => { const { startHost } = await import('./host.mjs'); host = await startHost({ port: 8080 }); win = new BrowserWindow({ width: 1280, height: 720, backgroundColor: '#0a1220', autoHideMenuBar: true, webPreferences: { preload: require('node:path').join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true } }); win.setMenuBarVisibility(false); win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', (event, url) => { if (new URL(url).origin !== `http://127.0.0.1:${host.port}`)
    event.preventDefault(); }); ipcMain.handle('muweb:fullscreen', () => { if (win && !win.isDestroyed())
    win.setFullScreen(!win.isFullScreen()); }); ipcMain.handle('muweb:quit', () => app.quit()); await win.loadURL(`http://127.0.0.1:${host.port}`); }).catch(e => { console.error(e); app.quit(); });
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => host?.close());
