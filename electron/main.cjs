const { app, BrowserWindow, shell, ipcMain, Tray, Menu, safeStorage } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { createWhatsAppService } = require("./whatsapp-service.cjs");
const { createElectronOidcService } = require("./oidc-service.cjs");

// Preserve the existing Windows browser profile, linked WhatsApp session, message queue and caches
// after the visible product is renamed AXIVESTRA. productName otherwise changes Electron userData.
const previousProductDataPath = path.join(app.getPath("appData"), "EstateFlow");
fs.mkdirSync(previousProductDataPath, { recursive: true });
app.setPath("userData", previousProductDataPath);

// One desktop process owns the shared WhatsApp linked-device auth directory.
// A second process can otherwise create a competing socket and disconnect the first.
const hasSingleInstanceLock = app.requestSingleInstanceLock();
if (!hasSingleInstanceLock) app.quit();

let mainWindow = null;
let tray = null;
let whatsappService = null;
let oidcService = null;
let pendingProtocolUrl = process.argv.find(value => typeof value === "string" && value.startsWith("axivestra://auth/callback")) || null;
let isQuitting = false;

function handleProtocolUrl(url) {
  if (typeof url !== "string" || !url.startsWith("axivestra://auth/callback")) return;
  if (oidcService) void oidcService.handleCallback(url);
  else pendingProtocolUrl = url;
}

function createWindow() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.show();
    mainWindow.focus();
    return;
  }
  const win = new BrowserWindow({
    width: 1440, height: 940, minWidth: 980, minHeight: 700,
    show: false, autoHideMenuBar: true, title: "AXIVESTRA — Asset Intelligence",
    icon: path.join(__dirname, "..", "build", "axivestra.ico"),
    backgroundColor: "#071525",
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true, nodeIntegration: false, sandbox: true
    }
  });
  mainWindow = win;
  // A Windows logon launch starts the sender hidden so schedules can keep running
  // without opening a visible window; the tray menu can always restore the window.
  const launchHidden = process.argv.includes("--hidden");
  win.once("ready-to-show", () => { if (!launchHidden) win.show(); });
  win.on("closed", () => { if (mainWindow === win) mainWindow = null; });
  win.on("close", event => {
    if (!isQuitting && process.platform === "win32") {
      event.preventDefault();
      win.hide();
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url.startsWith("https://")) shell.openExternal(url);
    return { action: "deny" };
  });
  win.loadFile(path.join(__dirname, "..", "dist", "index.html"));
}

async function createTray() {
  try {
    const icon = await app.getFileIcon(process.execPath, { size: "small" });
    tray = new Tray(icon);
    tray.setToolTip("AXIVESTRA — Asset Intelligence running");
    tray.setContextMenu(Menu.buildFromTemplate([
      { label: "Open AXIVESTRA", click: () => createWindow() },
      { label: "Background sender is running", enabled: false },
      { type: "separator" },
      { label: "Exit AXIVESTRA (stops scheduled sending)", click: () => {
        const { dialog } = require("electron");
        const choice = dialog.showMessageBoxSync({
          type: "warning",
          buttons: ["Keep running in background", "Exit anyway"],
          defaultId: 0,
          cancelId: 0,
          title: "Stop scheduled WhatsApp messages?",
          message: "Exiting AXIVESTRA stops scheduled delivery on this PC.",
          detail: "To keep messages sending, leave AXIVESTRA in the system tray. Windows must be powered on, awake and online, with WhatsApp still linked."
        });
        if (choice === 1) { isQuitting = true; if (whatsappService) whatsappService.stop(); app.quit(); }
      } }
    ]));
    tray.on("double-click", () => createWindow());
  } catch (_) {}
}

app.on("second-instance", (_event, commandLine) => {
  if (!hasSingleInstanceLock) return;
  const authUrl = Array.isArray(commandLine) ? commandLine.find(value => typeof value === "string" && value.startsWith("axivestra://auth/callback")) : null;
  if (authUrl) handleProtocolUrl(authUrl);
  if (mainWindow && !mainWindow.isDestroyed()) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.show();
    mainWindow.focus();
  } else if (app.isReady()) {
    createWindow();
  }
});

app.on("open-url", (event, url) => {
  event.preventDefault();
  handleProtocolUrl(url);
});

app.whenReady().then(() => {
  if (!hasSingleInstanceLock) return;
  try { app.setAsDefaultProtocolClient("axivestra"); } catch (_) {}
  // Opt into run-at-login for the packaged Windows app. The background process starts
  // hidden and is controlled through its tray icon; Exit AXIVESTRA stops scheduling.
  if (process.platform === "win32" && app.isPackaged) {
    try {
      app.setLoginItemSettings({ openAtLogin: true, path: process.execPath, args: ["--hidden"] });
    } catch (_) {}
  }
  oidcService = createElectronOidcService({
    app,
    shell,
    ipcMain,
    safeStorage,
    isTrustedSender: event => Boolean(
      mainWindow && !mainWindow.isDestroyed() &&
      event && event.sender === mainWindow.webContents
    ),
    notify: payload => {
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send("axivestra:auth:update", payload);
      }
    }
  });
  whatsappService = createWhatsAppService({
    app, ipcMain,
    notify: payload => {
      if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.webContents.isDestroyed()) {
        mainWindow.webContents.send("estateflow:wa:update", payload);
      }
    }
  });
  createWindow();
  if (pendingProtocolUrl) {
    const initialAuthUrl = pendingProtocolUrl;
    pendingProtocolUrl = null;
    void oidcService.handleCallback(initialAuthUrl);
  }
  void createTray();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
    else if (mainWindow) createWindow();
  });
});

app.on("before-quit", () => {
  isQuitting = true;
  if (whatsappService) whatsappService.stop();
});
app.on("window-all-closed", () => {});
