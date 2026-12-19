const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs/promises");

function modsDirectory() {
  const portableDirectory = process.env.PORTABLE_EXECUTABLE_DIR;
  const gameDirectory = portableDirectory || path.dirname(process.execPath);
  return path.join(gameDirectory, "Mods");
}

ipcMain.handle("among-mods:scan", async () => {
  const directory = modsDirectory();
  await fs.mkdir(directory, { recursive: true });
  const entries = await fs.readdir(directory, { withFileTypes: true });
  return entries
    .filter(entry => entry.isFile() && entry.name.toLowerCase().endsWith(".zip"))
    .map(entry => entry.name);
});

function open() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 620,
    backgroundColor: "#080f1d",
    title: "Among Us GPT",
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.cjs"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, "..", "www", "index.html"));
}

app.whenReady().then(() => {
  open();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) open();
  });
});
app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});