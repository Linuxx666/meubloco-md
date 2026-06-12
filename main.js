const { app, BrowserWindow, Menu, shell, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs/promises');

app.disableHardwareAcceleration();

let mainWindow;
let isPinned = false;
let normalBounds = null;
let closeConfirmed = false;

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

  mainWindow.on('close', async (event) => {
    if (closeConfirmed) return;
    event.preventDefault();

    const canClose = await mainWindow.webContents.executeJavaScript(
      'window.confirmAppClose ? window.confirmAppClose() : true'
    );

    if (canClose) {
      closeConfirmed = true;
      mainWindow.close();
    }
  });
}

function getFileName(filePath) {
  return path.basename(filePath, path.extname(filePath));
}

function sanitizeFileName(name) {
  return (name || 'documento').replace(/[<>:"/\\|?*\x00-\x1F]/g, '-');
}

function getAssetFolder(filePath) {
  const dir = path.dirname(filePath);
  const base = sanitizeFileName(getFileName(filePath));
  return {
    dir,
    folderName: `${base}-assets`,
    folderPath: path.join(dir, `${base}-assets`)
  };
}

async function writeMarkdownWithAssets(filePath, markdown, assets = []) {
  let content = markdown;

  if (assets.length) {
    const { folderName, folderPath } = getAssetFolder(filePath);
    await fs.mkdir(folderPath, { recursive: true });

    for (const asset of assets) {
      const safeName = sanitizeFileName(asset.name);
      const buffer = Buffer.from(asset.data, 'base64');
      await fs.writeFile(path.join(folderPath, safeName), buffer);
      content = content.replaceAll(asset.token, `${folderName}/${safeName}`);
    }
  }

  await fs.writeFile(filePath, content, 'utf8');
}

ipcMain.handle('open-file', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: 'Abrir documento',
    properties: ['openFile'],
    filters: [
      { name: 'Documentos', extensions: ['md', 'markdown', 'txt', 'html'] },
      { name: 'Todos os arquivos', extensions: ['*'] }
    ]
  });

  if (result.canceled || !result.filePaths[0]) return null;

  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, 'utf8');
  return {
    filePath,
    name: getFileName(filePath),
    extension: path.extname(filePath).toLowerCase(),
    content
  };
});

ipcMain.handle('save-file', async (_event, payload) => {
  let filePath = payload.filePath;

  if (!filePath || payload.saveAs) {
    const result = await dialog.showSaveDialog(mainWindow, {
      title: 'Salvar documento',
      defaultPath: filePath || `${sanitizeFileName(payload.defaultName)}.md`,
      filters: [
        { name: 'Markdown', extensions: ['md'] },
        { name: 'HTML', extensions: ['html'] },
        { name: 'Texto', extensions: ['txt'] }
      ]
    });

    if (result.canceled || !result.filePath) return null;
    filePath = result.filePath;
  }

  const extension = path.extname(filePath).toLowerCase();
  if (extension === '.html') {
    await fs.writeFile(filePath, payload.html || payload.content || '', 'utf8');
  } else if (extension === '.txt') {
    await fs.writeFile(filePath, payload.text || payload.content || '', 'utf8');
  } else {
    await writeMarkdownWithAssets(filePath, payload.markdown || payload.content || '', payload.assets || []);
  }

  return {
    filePath,
    name: getFileName(filePath)
  };
});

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
    {
      label: 'Arquivo',
      submenu: [
        { label: 'Nova aba', accelerator: 'Ctrl+N', click: () => mainWindow?.webContents.executeJavaScript('addTab()') },
        { label: 'Abrir...', accelerator: 'Ctrl+O', click: () => mainWindow?.webContents.executeJavaScript('openDocument()') },
        { type: 'separator' },
        { label: 'Salvar', accelerator: 'Ctrl+S', click: () => mainWindow?.webContents.executeJavaScript('saveCurrentTab()') },
        { label: 'Salvar como...', accelerator: 'Ctrl+Shift+S', click: () => mainWindow?.webContents.executeJavaScript('saveCurrentTab(true)') },
        { type: 'separator' },
        { role: 'quit', label: 'Sair' }
      ]
    },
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
