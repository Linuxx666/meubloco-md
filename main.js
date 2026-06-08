const { app, BrowserWindow, Menu, shell, ipcMain } = require('electron');
const path = require('path');

app.disableHardwareAcceleration();

let mainWindow;
let isPinned = false;
let normalBounds = null;

const NORMAL_SIZE = { width: 1100, height: 750, minWidth: 600, minHeight: 400 };
const PIN_SIZE = { width: 380, height: 520, minWidth: 260, minHeight: 200 };

function createWindow() {
  mainWindow = new BrowserWindow({
    ...NORMAL_SIZE,
    icon: path.join(__dirname, 'assets', 'icon.png'),
    title: 'Bloco.md',
    backgroundColor: '#1a1a1e',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
    },
    autoHideMenuBar: true,
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });
}

ipcMain.handle('toggle-pin', () => {
  if (!mainWindow) return false;

  isPinned = !isPinned;

  if (isPinned) {
    normalBounds = mainWindow.getBounds();
    const { x, y, width } = normalBounds;
    const pinX = x + width - PIN_SIZE.width;

    mainWindow.setMinimumSize(PIN_SIZE.minWidth, PIN_SIZE.minHeight);
    mainWindow.setBounds({ x: pinX, y, width: PIN_SIZE.width, height: PIN_SIZE.height }, true);
    mainWindow.setAlwaysOnTop(true, 'floating');
  } else {
    mainWindow.setAlwaysOnTop(false);
    mainWindow.setMinimumSize(NORMAL_SIZE.minWidth, NORMAL_SIZE.minHeight);
    if (normalBounds) mainWindow.setBounds(normalBounds, true);
  }

  mainWindow.webContents.send('pin-changed', isPinned);
  return isPinned;
});

function buildMenu() {
  const template = [
    { label: 'Arquivo', submenu: [{ role: 'quit', label: 'Sair' }] },
    {
      label: 'Editar',
      submenu: [
        { role: 'undo', label: 'Desfazer' },
        { role: 'redo', label: 'Refazer' },
        { type: 'separator' },
        { role: 'cut', label: 'Recortar' },
        { role: 'copy', label: 'Copiar' },
        { role: 'paste', label: 'Colar' },
        { role: 'selectAll', label: 'Selecionar tudo' },
      ]
    },
    {
      label: 'Exibir',
      submenu: [
        { role: 'resetZoom', label: 'Zoom padrão' },
        { role: 'zoomIn', label: 'Aumentar zoom' },
        { role: 'zoomOut', label: 'Diminuir zoom' },
        { type: 'separator' }, 
        { role: 'togglefullscreen', label: 'Tela cheia' },
      ]
    }
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

app.whenReady().then(() => {
  buildMenu();
  createWindow();
});

app.on('window-all-closed', () => app.quit());
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
