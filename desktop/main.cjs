const { app, BrowserWindow, ipcMain } = require("electron");
const fs = require("node:fs/promises");
const path = require("node:path");

function createWindow() {
    const window = new BrowserWindow({
        width: 1060,
        height: 880,
        minWidth: 520,
        minHeight: 700,
        title: "Speed Rush — Pro Arcade Racing",
        autoHideMenuBar: true,
        backgroundColor: "#070b14",
        webPreferences: {
            preload: path.join(__dirname, "preload.cjs"),
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true
        }
    });

    window.loadFile(path.join(__dirname, "..", "frontend", "index.html"));
}

ipcMain.handle("speed-rush:race-engine", async function() {
    const wasmPath = path.join(
        __dirname,
        "..",
        "frontend",
        "JS",
        "race-engine.wasm"
    );
    return new Uint8Array(await fs.readFile(wasmPath));
});

app.whenReady().then(function() {
    createWindow();
    app.on("activate", function() {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindow();
        }
    });
});

app.on("window-all-closed", function() {
    if (process.platform !== "darwin") {
        app.quit();
    }
});
