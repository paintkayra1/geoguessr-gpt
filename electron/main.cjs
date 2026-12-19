const {app,BrowserWindow}=require("electron");const path=require("path");
function open(){const w=new BrowserWindow({width:1280,height:820,minWidth:900,minHeight:620,backgroundColor:"#080f1d",title:"Among Us GPT",autoHideMenuBar:true,webPreferences:{contextIsolation:true,nodeIntegration:false,sandbox:true}});w.loadFile(path.join(__dirname,"..","www","index.html"));}
app.whenReady().then(()=>{open();app.on("activate",()=>{if(BrowserWindow.getAllWindows().length===0)open();});});
app.on("window-all-closed",()=>{if(process.platform!=="darwin")app.quit();});