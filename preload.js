const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('bridge',{call:(op,args={})=>ipcRenderer.invoke('task',op,args),listen:fn=>ipcRenderer.on('event',(_,x)=>fn(x))})
