const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("speedRushDesktop", {
    getRaceEngineWasm: function() {
        return ipcRenderer.invoke("speed-rush:race-engine");
    }
});
