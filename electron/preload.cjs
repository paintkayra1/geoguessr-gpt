const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("amongMods", {
  scan: () => ipcRenderer.invoke("among-mods:scan")
});