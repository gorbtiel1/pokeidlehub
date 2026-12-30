"use strict";
const {contextBridge,ipcRenderer}=require("electron");
const methods=["createSession","openPage","closePage","reloadPage","navigate","setBounds","setVisible","openWindow","setZoom","setMuted","clearSession","getStatus","getPerformance","saveSettings","restoreSessions","notify","setAlwaysOnTop","showGroup","setLayout","openExternal"];
const bridge={version:"0.1.0"};
for(const name of methods) bridge[name]=(...args)=>ipcRenderer.invoke("hub:"+name,...args);
bridge.onPageClosed=(callback)=>{
  if(typeof callback!=="function") throw new Error("Callback inválido");
  const handler=(_event,id)=>callback(id);
  ipcRenderer.on("hub:session-closed",handler);
  return ()=>{ipcRenderer.removeListener("hub:session-closed",handler);};
};
contextBridge.exposeInMainWorld("pokeidleHub",bridge);
