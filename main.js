const {app,BrowserWindow,ipcMain,shell,dialog,nativeImage}=require('electron')
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{createInterface}=require('readline')
const base=path.join(app.getPath('home'),'.minecraft_launcher'),res=app.isPackaged?process.resourcesPath:__dirname
const read=(p,f)=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):f
const prefs=path.join(base,'react-settings.json')
let win,busy=false
const send=x=>{if(!win.isDestroyed())win.webContents.send('event',x)}
function root(id){
 if(!/^(default|[a-f0-9-]{36})$/.test(id))throw Error('Сборка не найдена')
 const dir=id==='default'?base:path.join(base,'instances',id)
 for(const k of ['mods','screenshots'])fs.mkdirSync(path.join(dir,k),{recursive:true})
 return dir
}
function python(data){
 return new Promise((resolve,reject)=>{
 const child=spawn(path.join(res,'runtime','python.exe'),['-X','utf8','-u','-c',"import sys,runpy;sys.path.insert(0,sys.argv[1]);runpy.run_module('engine',run_name='__main__')",res],{cwd:res,windowsHide:true})
 let err='',answer
 child.on('error',reject)
 child.stderr.on('data',b=>err=(err+b).slice(-800))
 createInterface({input:child.stdout}).on('line',line=>{
 try{const v=JSON.parse(line)
 if('result'in v)answer=v.result
 else if(v.error)err=v.error
 else{if(v.started&&data.minimize)win.minimize();send(v)}
 }catch{}})
 child.on('close',()=>{if(data.op==='play'&&win.isMinimized())win.restore();answer===undefined?reject(Error(err||'Ошибка запуска Python')):resolve(answer)})
 child.stdin.on('error',reject)
 child.stdin.end(JSON.stringify(data)+'\n')
 })
}
ipcMain.handle('task',async(_,op,a)=>{
 const dir=root(a.id||'default')
 if(op==='load'){
 const old=read(path.join(base,'config.json'),{})
 const init=read(prefs,null)
 if(init)return init
 const {nickname='Player',version,server='',ram=4,theme='Purple',dim=9,blur=false,minimize=true,slim=false,wall='Роща',snapshots=false}=old
 let skin='assets/skin.png'
 if(old.skin&&/\.png$/i.test(old.skin)&&fs.existsSync(old.skin))skin=nativeImage.createFromPath(old.skin).toDataURL()
 return {nickname,server,theme,dim,blur,minimize,slim,skin,snapshots,wall:Math.max(0,['Аметист','Роща','Космос','Сияние'].indexOf(wall)),active:'default',profiles:[{id:'default',name:'Основная',mc:version||'1.21.1',ram,loader:'fabric'}]}
 }
 if(op==='save'){fs.writeFileSync(prefs+'.tmp',JSON.stringify(a));fs.renameSync(prefs+'.tmp',prefs);return}
 if(op==='site')return shell.openExternal('https://mafrenok.github.io/Mafryata.com/')
 if(op==='folder'){const error=await shell.openPath(path.join(dir,a.shots?'screenshots':'mods'));if(error)throw Error(error);return}
 if(op==='installed')return read(path.join(dir,'mafryata-mods.json'),{})
 if(op==='images'){
 const files=[]
 for(const p of a.profiles){
 const folder=path.join(root(p.id),'screenshots')
 for(const f of fs.readdirSync(folder,{withFileTypes:true}))if(f.isFile()&&/\.(png|jpe?g|webp)$/i.test(f.name))files.push({id:p.id,name:f.name,profile:p.name,time:fs.statSync(path.join(folder,f.name)).mtimeMs})
 }return files.sort((a,b)=>b.time-a.time)
 }
 if(['image','trash'].includes(op)){
 if(path.basename(a.name)!==a.name||!/^([^:]+)\.(png|jpe?g|webp)$/i.test(a.name))throw Error('Имя файла')
 const f=path.join(dir,'screenshots',a.name)
 if(!fs.lstatSync(f).isFile())throw Error('Файл недоступен')
 if(op==='trash')return shell.trashItem(f)
 const img=nativeImage.createFromPath(f)
 return (a.full?img:img.resize({width:320})).toDataURL()
 }
 if(op==='choose'){
 const {filePaths:[f]}=await dialog.showOpenDialog(win,{filters:[{name:'Изображения',extensions:a.skin?['png']:['png','jpg','jpeg','webp']}]})
 if(!f)return null
 const img=nativeImage.createFromPath(f),s=img.getSize()
 if(img.isEmpty()||a.skin&&(s.width!==64||![32,64].includes(s.height)))throw Error('Проверь размер PNG • 64×64 или 64×32')
 return (s.width>2300?img.resize({width:2300}):img).toDataURL()
 }
 if(op==='update')return check()
 if(!['catalog','versions','search','sync','skin','play','pack'].includes(op))throw Error('Команда недоступна')
 const lock=['play','sync','pack'].includes(op)
 if(lock&&busy)throw Error('Дождись завершения игры или установки')
 if(lock)busy=true
 try{return await python({...a,op,root:dir})}finally{if(lock)busy=false}
})
async function check(){
 const {autoUpdater:u}=require('electron-updater')
 const r=await u.checkForUpdates()
 return r?.isUpdateAvailable?'Обновление загружается':'Новых версий нет'
}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 win=new BrowserWindow({width:1180,height:780,minWidth:960,minHeight:650,autoHideMenuBar:true,backgroundColor:'#141122',icon:path.join(res,'icon.ico'),webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 win.on('close',e=>{if(busy){e.preventDefault();send({log:'Сначала закрой игру или дождись загрузки'})}})
 win.loadFile('index.html')
 if(app.isPackaged){
 const {autoUpdater:u}=require('electron-updater')
 u.on('error',()=>{});u.on('update-downloaded',()=>send({log:'Обновление установится при выходе'}))
 check().catch(()=>{})
 }
})
