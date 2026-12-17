const {contextBridge,ipcRenderer}=require('electron')
contextBridge.exposeInMainWorld('bridge',{call:(op,args={})=>ipcRenderer.invoke('task',op,args),listen:fn=>ipcRenderer.on('event',(_,x)=>fn(x))})

// Native caption regions also maximize on double click. Track a real drag instead.
let pointer=null
function finishDrag(e){
 if(pointer===null || (e.pointerId!=null && e.pointerId!==pointer))return
 pointer=null
 ipcRenderer.send('window-drag','end')
}
window.addEventListener('pointerdown',e=>{
 if(pointer!==null || e.button!==0 || !e.isPrimary)return
 const handle=e.target.closest('.drag,.brand')
 if(!handle)return
 e.preventDefault()
 handle.setPointerCapture(e.pointerId)
 pointer=e.pointerId
 ipcRenderer.send('window-drag','start')
})
window.addEventListener('pointermove',e=>{
 if(e.pointerId!==pointer)return
 if(!(e.buttons&1))return finishDrag(e)
 ipcRenderer.send('window-drag','move')
})
for(const event of ['pointerup','pointercancel','lostpointercapture','blur'])
 window.addEventListener(event,finishDrag)
