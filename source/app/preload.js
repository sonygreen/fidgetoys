const {contextBridge,ipcRenderer}=require('electron');
contextBridge.exposeInMainWorld('fidget',{send:(n,v)=>{if(['ready','hide','menu','dark','more','ask','stop','toyError','grab','drag','drop','shake'].includes(n))ipcRenderer.send(n,v)},onToast:f=>ipcRenderer.on('toast',(e,s)=>f(s)),onChat:f=>ipcRenderer.on('chat',(e,s)=>f(s)),onState:f=>ipcRenderer.on('state',(e,s)=>f(s))});
