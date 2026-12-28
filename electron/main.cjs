"use strict";
const {app,BrowserWindow,BaseWindow,WebContentsView,session,ipcMain,shell,Notification,dialog}=require("electron");
const {spawn}=require("node:child_process");
const {join}=require("node:path");
const {existsSync}=require("node:fs");
const {stripVTControlCharacters}=require("node:util");
const {partition,https,page,allowedNavigation,grid}=require("./policy.cjs");
const root=join(__dirname,"..");
const origin="http://127.0.0.1:4179";
const views=new Map(), windows=new Map(), initialized=new Set(), layouts=new Map();
let main, server, quitting=false;
app.setName("PokeIdle Hub");
app.setPath("userData",join(app.getPath("appData"),"PokeIdle Hub"));
const prefs={contextIsolation:true,nodeIntegration:false,sandbox:true,webSecurity:true};
function getSession(key){
  partition(key);
  const s=session.fromPartition(key);
  if(!initialized.has(key)){
    s.setPermissionRequestHandler((_wc,_permission,cb)=>cb(false));
    s.setPermissionCheckHandler(()=>false);
    initialized.add(key);
  }
  return s;
}
function groupName(group){
  if(!["accounts","lives","hunt"].includes(group)) throw new Error("Janela inválida");
  return group;
}
function arrange(group){
  const w=windows.get(group);
  if(!w || w.isDestroyed()) return;
  const list=[...views.values()].filter(v=>v.group===group && v.visible);
  const {width,height}=w.getContentBounds();
  grid(list.length,width,height,layouts.get(group)).forEach((bounds,i)=>list[i].view.setBounds(bounds));
}
function closePage(id,send=true){
  const item=views.get(id);
  if(!item) return;
  views.delete(id);
  const w=windows.get(item.group);
  if(w && !w.isDestroyed()) w.contentView.removeChildView(item.view);
  if(!item.view.webContents.isDestroyed()) item.view.webContents.close();
  if(send && !quitting && main && !main.isDestroyed()) main.webContents.send("hub:session-closed",id);
  if(w && !w.isDestroyed() && ![...views.values()].some(v=>v.group===item.group)) w.close();
  else arrange(item.group);
}
function ensureWindow(group){
  groupName(group);
  const existing=windows.get(group);
  if(existing && !existing.isDestroyed()) return existing;
  const w=new BaseWindow({title:{"accounts":"PokeIdle Hub — Contas","lives":"PokeIdle Hub — Lives","hunt":"PokeIdle Hub — Hunt"}[group],width:1100,height:750,minWidth:360,minHeight:240,backgroundColor:"#101319"});
  windows.set(group,w);
  w.on("resize",()=>arrange(group));
  w.on("closed",()=>{
    windows.delete(group);
    for(const [id,item] of [...views]) if(item.group===group) closePage(id);
  });
  return w;
}
async function openPage(id,raw,key){
  const info=page(id,raw,key);
  let item=views.get(id);
  if(item && item.key!==key){closePage(id,false);item=undefined;}
  if(item){
    if(item.raw!==info.url.href){
      item.info=info; item.raw=info.url.href;
      await item.view.webContents.loadURL(item.raw);
    }
    const w=ensureWindow(item.group);
    if(!item.visible){item.visible=true;w.contentView.addChildView(item.view);arrange(item.group);}
    w.show();
    return;
  }
  if(views.size>=105) throw new Error("Limite de páginas atingido");
  const w=ensureWindow(info.group);
  const view=new WebContentsView({webPreferences:{...prefs,session:getSession(key)}});
  item={group:info.group,key,raw:info.url.href,info,view,visible:true};
  views.set(id,item);
  const wc=view.webContents;
  const allow=(_event,details)=>{
    const target=typeof details==="string"?details:details?.url;
    if(!allowedNavigation(item.info,target)) _event.preventDefault();
  };
  wc.on("will-navigate",allow);
  wc.on("will-redirect",allow);
  wc.setWindowOpenHandler(()=>({action:"deny"}));
  w.contentView.addChildView(view);
  arrange(info.group);
  w.show();
  try { await wc.loadURL(info.url.href); }
  catch(error){ if(views.get(id)===item) closePage(id); throw error; }
}
function itemFor(id){
  const item=views.get(id);
  if(!item || item.view.webContents.isDestroyed()) throw new Error("Página não está aberta");
  return item;
}
function boolean(v){if(typeof v!=="boolean") throw new Error("Valor inválido");return v;}
const handlers={
  createSession:key=>{getSession(key);},
  openPage,
  openWindow:openPage,
  closePage:id=>closePage(id),
  reloadPage:id=>itemFor(id).view.webContents.reload(),
  navigate:(id,direction)=>{
    const history=itemFor(id).view.webContents.navigationHistory;
    if(direction==="back"){if(history.canGoBack())history.goBack();}
    else if(direction==="forward"){if(history.canGoForward())history.goForward();}
    else throw new Error("Direção inválida");
  },
  setBounds:()=>{throw new Error("Mosaico gerenciado pela janela nativa nesta versão");},
  setVisible:(id,visible)=>{
    boolean(visible);
    const item=itemFor(id);
    if(item.group==="lives" && !visible) throw new Error("Feche a transmissão em vez de ocultá-la");
    const w=ensureWindow(item.group);
    if(item.visible!==visible){
      if(visible)w.contentView.addChildView(item.view);
      else w.contentView.removeChildView(item.view);
      item.visible=visible;arrange(item.group);
    }
  },
  setZoom:(id,zoom)=>{
    if(!Number.isFinite(zoom)||zoom<0.5||zoom>2.5)throw new Error("Zoom inválido");
    itemFor(id).view.webContents.setZoomFactor(zoom);
  },
  setMuted:(id,muted)=>itemFor(id).view.webContents.setAudioMuted(boolean(muted)),
  clearSession:async(key,kind)=>{
    if(!["cookies","cache","all"].includes(kind))throw new Error("Tipo inválido");
    if([...views.values()].some(v=>v.key===key))throw new Error("Feche as páginas deste perfil antes de limpar");
    const result=await dialog.showMessageBox(main,{type:"warning",buttons:["Cancelar","Limpar"],defaultId:0,cancelId:0,message:"Limpar somente "+partition(key)+"?"});
    if(result.response!==1)return;
    const s=getSession(key);
    if(kind==="cache"||kind==="all")await s.clearCache();
    if(kind==="cookies")await s.clearStorageData({storages:["cookies"]});
    if(kind==="all")await s.clearStorageData();
  },
  getStatus:id=>{
    const wc=itemFor(id).view.webContents;
    return {loading:wc.isLoading(),url:wc.getURL()};
  },
  getPerformance:()=>{
    const m=app.getAppMetrics();
    return {memoryMB:Math.round(m.reduce((sum,p)=>sum+(p.memory?.workingSetSize??0),0)/1024),cpuPercent:Math.round(m.reduce((sum,p)=>sum+(p.cpu?.percentCPUUsage??0),0)*10)/10};
  },
  saveSettings:()=>{throw new Error("Preferências já persistidas pelo armazenamento local da interface");},
  restoreSessions:()=>{for(const w of windows.values()) if(!w.isDestroyed())w.show();},
  notify:(title,body)=>{
    if(typeof title!=="string"||typeof body!=="string"||title.length>100||body.length>500)throw new Error("Notificação inválida");
    if(Notification.isSupported())new Notification({title,body}).show();
  },
  setAlwaysOnTop:(group,enabled)=>{
    const w=windows.get(groupName(group));
    if(!w||w.isDestroyed())throw new Error("Abra uma página nesta janela primeiro");
    w.setAlwaysOnTop(boolean(enabled));
  },
  showGroup:group=>{
    const w=windows.get(groupName(group));
    if(!w||w.isDestroyed())throw new Error("Nenhuma página aberta");
    if(w.isMinimized())w.restore();
    w.show();w.focus();
  },
  setLayout:(group,layout)=>{
    groupName(group);
    if(!["auto","1","2","4","6","8"].includes(layout))throw new Error("Layout não suportado");
    layouts.set(group,layout);arrange(group);
  },
  openExternal:raw=>shell.openExternal(https(raw).href)
};
function register(){
  for(const [method,handler] of Object.entries(handlers)){
    ipcMain.handle("hub:"+method,(event,...args)=>{
      if(!main || event.sender!==main.webContents || event.senderFrame!==main.webContents.mainFrame || new URL(event.senderFrame.url).origin!==origin)throw new Error("Origem IPC não autorizada");
      return handler(...args);
    });
  }
}
async function startServer(){
  const vite=join(root,"node_modules","vite","bin","vite.js");
  if(!existsSync(vite))throw new Error("Instale as dependências do projeto com bun install na pasta principal.");
  server=spawn(process.execPath,[vite,"dev","--host","127.0.0.1","--port","4179","--strictPort"],{cwd:root,env:{...process.env,ELECTRON_RUN_AS_NODE:"1",NO_COLOR:"1",FORCE_COLOR:"0"},windowsHide:true,stdio:["ignore","pipe","pipe"]});
  await new Promise((resolve,reject)=>{
    const timer=setTimeout(()=>reject(new Error("O servidor local não iniciou em 60 segundos.")),60000);
    let output="", stdout="";
    const finish=err=>{clearTimeout(timer);err?reject(err):resolve();};
    server.on("error",finish);
    server.on("exit",code=>{
      finish(new Error("Servidor local encerrou ("+code+"). "+output.slice(-1000)));
      if(main && !quitting){dialog.showErrorBox("PokeIdle Hub","O servidor local encerrou.");app.quit();}
    });
    server.stderr.on("data",data=>{output+=String(data);console.error(String(data));});
    server.stdout.on("data",data=>{
      stdout+=String(data);output+=String(data);console.log(String(data));
      // Vite may split the URL across ANSI color sequences and output chunks.
      const clean=stripVTControlCharacters(stdout);
      if(clean.includes(origin))finish();
    });
  });
  const response=await fetch(origin,{signal:AbortSignal.timeout(120000),redirect:"error"});
  if(!response.ok)throw new Error("A interface local não respondeu corretamente.");
}
app.whenReady().then(async()=>{
  await startServer();
  main=new BrowserWindow({width:1400,height:900,minWidth:1024,minHeight:620,title:"PokeIdle Hub",backgroundColor:"#101319",webPreferences:{...prefs,preload:join(__dirname,"preload.cjs")}});
  main.webContents.session.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
  main.webContents.session.setPermissionCheckHandler(()=>false);
  main.webContents.on("will-navigate",(event,details)=>{
    const url=typeof details==="string"?details:details?.url;
    try{if(new URL(url).origin!==origin)event.preventDefault();}catch{event.preventDefault();}
  });
  main.webContents.setWindowOpenHandler(({url})=>{
    try{void shell.openExternal(https(url).href).catch(console.error);}catch{}
    return {action:"deny"};
  });
  main.on("closed",()=>{main=undefined;app.quit();});
  register();
  await main.loadURL(origin);
}).catch(error=>{dialog.showErrorBox("PokeIdle Hub",String(error.message??error));app.quit();});
app.on("before-quit",()=>{
  quitting=true;
  for(const id of [...views.keys()])closePage(id,false);
  if(server&&!server.killed)server.kill();
});
app.on("window-all-closed",()=>app.quit());
