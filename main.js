const {app,BrowserWindow,ipcMain,shell,dialog,nativeImage}=require('electron')
const fs=require('fs'),path=require('path'),{spawn}=require('child_process'),{createInterface}=require('readline')
const base=path.join(app.getPath('home'),'.minecraft_launcher'),res=app.isPackaged?process.resourcesPath:__dirname
const read=(p,f)=>fs.existsSync(p)?JSON.parse(fs.readFileSync(p,'utf8')):f
fs.mkdirSync(base,{recursive:true})
const prefs=path.join(base,'react-settings.json')
let win,busy=false
const send=x=>{if(!win.isDestroyed())win.webContents.send('event',x)}
let drag=null
ipcMain.on('window-drag',(event,phase)=>{
 if(!win || win.isDestroyed() || event.sender!==win.webContents)return
 if(phase==='end'||win.isMaximized()||win.isFullScreen()||win.isMinimized()){drag=null;return}
 const point=require('electron').screen.getCursorScreenPoint()
 if(phase==='start'){
  drag={point,origin:win.getPosition(),moving:false}
  return
 }
 if(!drag||phase!=='move')return
 const dx=point.x-drag.point.x,dy=point.y-drag.point.y
 if(!drag.moving && Math.max(Math.abs(dx),Math.abs(dy))<4)return
 drag.moving=true
 win.setPosition(drag.origin[0]+dx,drag.origin[1]+dy)
})
function root(id){
 if(!/^(default|[a-f0-9-]{36})$/.test(id))throw Error('Сборка не найдена')
 const config=read(path.join(base,'locations.json'),{})
 const dir=config[id]||(id==='default'?base:path.join(base,'instances',id))
 for(const k of ['mods','screenshots','resourcepacks','shaderpacks','config','saves','logs'])fs.mkdirSync(path.join(dir,k),{recursive:true})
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
 // Set these two public values to the same project as portal.js.
 if(op==='portalLogin'){
  const project='',apikey=''
  if(!project||!apikey)throw Error('Сервис аккаунтов Mafryata ещё не подключён')
  const email=String(a.email||'').trim(),token=String(a.token||'').trim()
  if(!/^\S+@\S+\.\S+$/.test(email)||email.length>254)throw Error('Проверь почту')
  if(token&&!/^\d{6,10}$/.test(token))throw Error('Проверь код')
  const r=await fetch(project+'/auth/v1/'+(token?'verify':'otp'),{
   method:'POST',headers:{apikey,'Content-Type':'application/json'},
   body:JSON.stringify(token?{email,token,type:'email'}:{email,create_user:false}),
   signal:AbortSignal.timeout(15000)
  })
  if(!r.ok)throw Error('Проверь регистрацию, почту и код. Попробуй позже.')
  if(!token)return null
  const {user}=await r.json()
  if(!user?.id||!user.email)throw Error('Не удалось подтвердить почту')
  return {email:user.email,id:user.id}
 }

 const dir=root(a.id||'default')
 if(op==='location'){
 if(busy)throw Error('Дождись завершения игры')
 const file=path.join(base,'locations.json'),map=read(file,{})
 if(a.reset)delete map[a.id]
 else{
 const selected=(await dialog.showOpenDialog(win,{properties:['openDirectory','createDirectory']})).filePaths[0]
 if(!selected)return dir
 if(fs.readdirSync(selected).length)throw Error('Выбери новую пустую папку')
 map[a.id]=selected
 }
 fs.writeFileSync(file+'.tmp',JSON.stringify(map));fs.renameSync(file+'.tmp',file)
 return root(a.id)
 }
 if(op==='min')return win.minimize()
 if(op==='max')return win.isMaximized()?win.unmaximize():win.maximize()
 if(op==='exit')return win.close()
 if(op==='discord')return shell.openExternal('https://discord.gg/WU2s5YCsh7')
 if(op==='telegram')return shell.openExternal('https://t.me/mafryata')
 if(op==='repo')return shell.openExternal('https://github.com/Mafrenok/MAFRYATA-Launcher')
 if(op==='startup')return app.setLoginItemSettings({openAtLogin:!!a.enabled})
 if(op==='cache')return win.webContents.session.clearCache()
 if(op==='java')return (await dialog.showOpenDialog(win,{filters:[{name:'Java',extensions:['exe']}]})).filePaths[0]
 if(op==='details')return {path:dir,count:fs.readdirSync(path.join(dir,'mods')).filter(f=>f.endsWith('.jar')).length,versions:fs.existsSync(path.join(dir,'versions'))?fs.readdirSync(path.join(dir,'versions')).filter(v=>fs.existsSync(path.join(dir,'versions',v,v+'.json'))):[]}
 if(op==='files'||op==='toggle'){
 const folder=path.join(dir,a.pack?'resourcepacks':'mods')
 const files=fs.readdirSync(folder,{withFileTypes:true}).filter(f=>f.isFile()&&(a.pack?/\.zip(\.disabled)?$/i:/\.jar(\.disabled)?$/i).test(f.name)).map(f=>f.name)
 if(op==='files')return files
 if(busy||!files.includes(a.file))throw Error('Файл занят или не найден')
 const to=path.join(folder,a.file.endsWith('.disabled')?a.file.slice(0,-9):a.file+'.disabled')
 if(fs.existsSync(to))throw Error('Файл уже существует')
 fs.renameSync(path.join(folder,a.file),to);return
 }
 if(op==='downloadUpdate'){
 if(busy)throw Error('Дождись завершения игры')
 return require('electron-updater').autoUpdater.downloadUpdate()
 }
 if(op==='load'){
 const old=read(path.join(base,'config.json'),{})
 const init=read(prefs,null)
 if(init)return init
 const {nickname='Player',version,server='',ram=4,theme='Purple',dim=9,blur=false,minimize=true,slim=false,wall='Роща',snapshots=false}=old
 let skin='assets/skin.png'
 if(old.skin&&/\.png$/i.test(old.skin)&&fs.existsSync(old.skin))skin=nativeImage.createFromPath(old.skin).toDataURL()
 return {nickname,server,theme,dim,blur,minimize,slim,skin,snapshots,wall:Math.max(0,['Аметист','Роща','Космос','Сияние'].indexOf(wall)),active:'default',profiles:[{id:'default',name:'Основная',mc:version||'1.21.11',ram,loader:'fabric'}]}
 }
 if(op==='save'){for(const profile of a.profiles)root(profile.id);fs.writeFileSync(prefs+'.tmp',JSON.stringify(a));fs.renameSync(prefs+'.tmp',prefs);return}
 if(op==='site')return shell.openExternal('https://mafrenok.github.io/Mafryata.com/')
 if(op==='folder'){const error=await shell.openPath(path.join(dir,a.rootFolder?'.':a.pack?'resourcepacks':a.shots?'screenshots':'mods'));if(error)throw Error(error);return}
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
 if(a.copy){require('electron').clipboard.writeImage(img);return}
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
 if(!['catalog','versions','search','sync','skin','play','pack','packs','addpack'].includes(op))throw Error('Команда недоступна')
 const lock=['play','sync','pack','addpack'].includes(op)
 if(lock&&busy)throw Error('Дождись завершения игры или установки')
 if(lock)busy=true
 try{return await python({...a,op,root:dir})}finally{if(lock)busy=false}
})
async function check(){
 const {autoUpdater:u}=require('electron-updater')
 u.autoDownload=false;const r=await u.checkForUpdates()
 return r?.isUpdateAvailable?'Доступно обновление':'Новых версий нет'
}
if(!app.requestSingleInstanceLock())app.quit()
else app.whenReady().then(()=>{
 win=new BrowserWindow({frame:false,width:1280,height:720,minWidth:960,minHeight:650,autoHideMenuBar:true,backgroundColor:'#141122',icon:path.join(res,'icon.ico'),webPreferences:{preload:path.join(__dirname,'preload.js'),sandbox:true,contextIsolation:true,nodeIntegration:false}})
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}))
 win.webContents.on('will-navigate',e=>e.preventDefault())
 win.on('close',e=>{if(busy){e.preventDefault();send({log:'Сначала закрой игру или дождись загрузки'})}})
 win.on('blur',()=>{drag=null})
 win.loadFile('index.html')
 if(app.isPackaged){
 const {autoUpdater:u}=require('electron-updater')
 u.autoDownload=false
 u.on('error',e=>send({log:e.message}))
 u.on('update-available',v=>send({update:v.version}))
 u.on('download-progress',v=>send({percent:Math.round(v.percent)}))
 u.on('update-downloaded',()=>{if(!busy)u.quitAndInstall(false,true);else send({log:'Обновление установится при выходе'})})
 }
})

