const {app,BrowserWindow} = require('electron');
let workspace;
async function openWorkspace() {
  const {startLocalWorkspace} = await import('./local-workspace.mjs');
  workspace = await startLocalWorkspace();
  const win = new BrowserWindow({width:1440,height:960,webPreferences:{sandbox:true,contextIsolation:true,nodeIntegration:false}});
  win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
  win.webContents.on('will-navigate',(event,url)=>{
    if (new URL(url).origin !== new URL(workspace.url).origin) event.preventDefault();
  });
  await win.loadURL(workspace.url+'live.html');
}
app.whenReady().then(openWorkspace).catch(error=>{console.error(error.message);app.exit(1)});
app.on('window-all-closed',()=>app.quit());
app.on('before-quit',()=>workspace?.server.close());
