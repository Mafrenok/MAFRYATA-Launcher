import React,{useEffect as effect,useState as state,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {SkinViewer,IdleAnimation} from 'skinview3d'
const {call,listen}=window.bridge,colors={Purple:'#c4a3ff',Green:'#72e4aa',Blue:'#83c6ff',Pink:'#ffabd5',Red:'#ff8e90'},walls=['Аметист','Роща','Космос','Сияние','Свой фон']
const navItems=['Главная','Гардеробная','Сборки','Моды','Скриншоты','Ресурс-паки','Профиль','Настройки']
const paths=[
'M3 10L12 3L21 10V21H15V14H9V21H3Z','M9 7a3 3 0 1 1 3 3v2L2 19h20L12 12','M2 8L12 3L22 8L12 13Z M2 12L12 17L22 12 M2 16L12 21L22 16',
'M3 4H9a3 3 0 1 1 6 0H20V10a3 3 0 1 1 0 6V21H14a3 3 0 1 0-6 0H3V15a3 3 0 1 0 0-6Z',
'M2 4H22V20H2Z M2 17L8 11L13 16L17 12L22 17 M16 8h.1',
'M2 7L12 2L22 7V17L12 22L2 17Z M2 7L12 12L22 7 M12 12V22',
'M17 8a5 5 0 1 1-10 0a5 5 0 1 1 10 0 M3 22a9 8 0 0 1 18 0',
'M10 2H14L15 5L18 4L21 7L20 10L23 11V14L20 15L21 18L18 21L15 20L14 23H10L9 20L6 21L3 18L4 15L1 14V11L4 10L3 7L6 4L9 5Z M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M2 12H22M12 2C6 5 6 19 12 22C18 19 18 5 12 2',
'M4 5Q7 3 9 3L10 5H14L15 3Q18 3 20 5Q23 10 23 18L17 21L15 18Q19 17 19 15Q12 19 5 15Q5 17 9 18L7 21L1 18Q1 10 4 5Z M10 12a2 2.4 0 1 0-4 0a2 2.4 0 1 0 4 0 M18 12a2 2.4 0 1 0-4 0a2 2.4 0 1 0 4 0',
'M2 11L21 3Q23 2 22 6L19 20Q19 22 17 21L10 16L18 8L8 14L2 12Z']
function Icon({i}){return <svg viewBox="0 0 24 24" aria-hidden="true"><path d={paths[i]} stroke={i>8?'none':'currentColor'} strokeWidth="1.6" fill={i>8?'currentColor':'none'} fillRule="evenodd" strokeLinejoin="round" strokeLinecap="round"/></svg>}
function hoodie(){
 const c=document.createElement('canvas');c.width=c.height=64
 const ctx=c.getContext('2d'),r=(x,y,w,h,color)=>{ctx.fillStyle='#'+color;ctx.fillRect(x,y,w,h)}
 r(0,0,32,16,'382030');r(8,8,8,8,'ffcebc')
 for(let i=0;i<8;i++)r(8+i,8,1,[5,4,3,2,3,2,3,5][i],i%2?'381d24':'502c2a')
 for(let x of [9,13]){r(x,12,2,2,'fff1fb');r(x===9?10:13,12,1,2,'863bcf');r(x,11,2,1,'29192a')}
 r(32,0,32,8,'541384');r(32,8,8,8,'491074');r(48,8,16,8,'39135d')
 r(40,8,8,1,'7529a5')
 r(16,16,24,16,'54147d');r(16,29,24,3,'3d0c66');r(21,20,1,5,'d499ff');r(26,20,1,4,'d499ff')
 r(21,26,6,3,'6c2199');r(25,22,1,2,'fffaff');r(27,22,1,2,'fffaff');r(26,23,1,1,'fffaff')
 for(let [x,y] of [[40,16],[32,48]]){r(x,y,16,16,'56167e');r(x,y+8,16,2,'ae52ff');r(x,y+12,16,3,'311044');r(x,y+15,16,1,'ffbfa2')}
 for(let [x,y] of [[0,16],[16,48]]){r(x,y,16,16,'211929');r(x,y+9,16,1,'342840');r(x,y+12,16,3,'8122be');r(x,y+15,16,1,'fff5ff');r(x+5,y+12,2,1,'faf1ff')}
 return c.toDataURL()
}
const mascot=hoodie()
const texture=s=>s==='assets/skin.png'?require('./assets/skin.png'):s||mascot
function Face({skin}){
 const ref=useRef()
 effect(()=>{const img=new Image();img.onload=()=>{if(!ref.current)return
 const ctx=ref.current.getContext('2d');ctx.clearRect(0,0,8,8)
 for(const x of [8,40])ctx.drawImage(img,x,8,8,8,0,0,8,8)}
 img.src=texture(skin)},[skin])
 return <canvas className="face" ref={ref} width="8" height="8"/>
}
function Avatar({skin,slim,motion=true}){
 const ref=useRef(),[failed,F]=state(false)
 effect(()=>{
 const canvas=ref.current,box=canvas.parentElement
 let v
 try{v=new SkinViewer({canvas,width:370,height:540,skin:texture(skin),model:slim?'slim':'default'})}
 catch{F(true);return}
 v.controls.enableRotate=true;v.controls.enableZoom=true;v.controls.enablePan=false
 v.controls.minDistance=24;v.controls.maxDistance=105
 v.playerObject.rotation.y=-.45;v.zoom=.93
 const player=v.playerObject.skin
 let x=0,y=0
 const move=e=>{if(e.buttons)return;x=e.clientX/innerWidth-.5;y=e.clientY/innerHeight-.5}
 const visibility=()=>{v.renderPaused=document.hidden}
 const observer=new ResizeObserver(()=>{if(box.clientHeight)v.setSize(box.clientWidth,box.clientHeight)})
 observer.observe(box)
 v.animation=new IdleAnimation()
 v.animation.speed=motion ? .7 : 0
 const tick=()=>{if(!document.hidden&&motion){player.head.rotation.y+=(x*.6-player.head.rotation.y)*.12;player.head.rotation.x+=(y*.38-player.head.rotation.x)*.12}}
 const id=motion?setInterval(tick,40):null
 window.addEventListener('pointermove',move);document.addEventListener('visibilitychange',visibility)
 return()=>{clearInterval(id);observer.disconnect();window.removeEventListener('pointermove',move);document.removeEventListener('visibilitychange',visibility);v.dispose()}
 },[skin,slim,motion])
 return <div className="model"><canvas ref={ref} title="Вращение мышью · масштаб колёсиком"/>{failed&&<strong>Для 3D требуется WebGL</strong>}</div>
}
function Files({p,pack=false}){
 const [files,S]=state([])
 const refresh=()=>{call('files',{id:p.id,pack}).then(S)}
 effect(refresh,[p.id,pack])
 return <details onToggle={e=>{if(e.currentTarget.open)refresh()}}><summary>Установленные файлы ({files.length})</summary>{files.map(file=><label key={file}>{file}<button onClick={async()=>{await call('toggle',{id:p.id,file,pack});refresh()}}>{file.endsWith('.disabled')?'Включить':'Отключить'}</button></label>)}</details>
}
function Packs({p,versions,task,E}){
 const [q,Q]=state(''),[mc,M]=state(p.mc),[resolution,R]=state(''),[page,P]=state(0),[data,A]=state(null),[preview,V]=state('')
 effect(()=>{let alive=true;A(null);const t=setTimeout(()=>task(async()=>{let d=await call('packs',{...p,q,mc,resolution,page});if(alive)A(d)}),350);return()=>{clearTimeout(t);alive=false}},[q,mc,resolution,page])
 return <><div className="row"><input placeholder="Поиск на Modrinth" value={q} onChange={e=>{Q(e.target.value);P(0)}}/><select value={mc} onChange={e=>{M(e.target.value);P(0)}}>{versions.map(v=><option key={v}>{v}</option>)}</select><select value={resolution} onChange={e=>{R(e.target.value);P(0)}}><option value="">Все разрешения</option>{[8,16,32,64,128,256,512].map(n=><option key={n}>{n}x</option>)}</select></div>
 <Files p={p} pack/><button onClick={()=>call('folder',{id:p.id,pack:true})}>Папка ресурс-паков</button>
 {preview?<button onClick={()=>V('')}><img className="full" width="100%" src={preview}/></button>:<div className="scroll">{data?.hits.map(m=><div className="card row" key={m.project_id}>{m.icon_url&&<button onClick={()=>V(m.gallery?.[0]||m.icon_url)}><img width="58" src={m.icon_url}/></button>}<div>{m.title}<small>{m.description}</small></div><button onClick={()=>task(async()=>{E('Загрузка…');E(await call('addpack',{...p,mc,project:m.project_id}))})}>Установить</button></div>)}{data&&!data.hits.length&&'Нет результатов'}</div>}
 <div className="row"><button disabled={!page} onClick={()=>P(page-1)}>‹</button>{page+1}<button disabled={!data||data.total_hits<=(page+1)*20} onClick={()=>P(page+1)}>›</button></div></>
}
function Mods({p,close,play,status}){
 const [q,Q]=state(''),[cat,C]=state(''),[page,P]=state(0),[res,R]=state(null),[picked,S]=state({}),[old,O]=state({}),[list,L]=state(null),[pins,V]=state({}),[err,E]=state(''),[busy,B]=state(true),[done,D]=state(false)
 const keys=Object.keys(picked)
 const task=async fn=>{E('');B(true);try{await fn()}catch(e){E(e.message)}finally{B(false)}}
 effect(()=>{task(async()=>{const o=await call('installed',p);O(o);S(Object.fromEntries(Object.entries(o).filter(([k,a])=>a.direct).map(([k,a])=>[k,a.title])))})},[])
 effect(()=>{let stale=false;R(null);let t=setTimeout(()=>call('search',{...p,q,page,category:cat}).then(x=>{if(!stale){R(x);E('')}}).catch(e=>{if(!stale)E(e.message)}),350);return()=>{stale=true;clearTimeout(t)}},[q,cat,page])
 function toggle(id,title){const next={...picked};if(next[id])delete next[id];else next[id]=title;S(next)}
 function review(){task(async()=>{
 const rows=await call('versions',{...p,projects:keys})
 const next={}
 for(const id of keys){
 const a=rows[id]
 if(!a.length)throw Error('Нет совместимых файлов • '+picked[id])
 next[id]=(a.find(v=>v.id===(pins[id]||old[id]?.id))||a.find(v=>v.type==='release')||a[0]).id
 }V(next);L(rows)
 })}
 function save(start){task(async()=>{const o=await call('sync',{...p,pins});O(o);D(true);if(start){close();play()}})}
 return <><div className="row"><b>{p.name} · {p.loader} {p.mc}</b><button onClick={()=>call('folder',p)}>Открыть папку mods ↗</button></div>
 {done?<><h2>Сохранено в mods</h2><div className="scroll">{Object.values(old).map(v=><p key={v.file}>{v.direct?'✓ ':'Зависимость · '}{v.file}</p>)}</div><button className="primary" onClick={close}>Готово</button></>:list?<><h3>Шаг 2 из 2 · Выбери версии модов</h3><button onClick={()=>V(Object.fromEntries(keys.map(k=>[k,(list[k].find(v=>v.type==='release')||list[k][0]).id])))}>Выбрать последние релизы</button><div className="scroll">{keys.map(id=><label className="card" key={id}><b>{picked[id]}</b><select value={pins[id]} onChange={e=>V({...pins,[id]:e.target.value})}>{list[id].map(v=><option value={v.id} key={v.id}>{v.name} · {v.type}</option>)}</select></label>)}
 {Object.entries(old).filter(([id,v])=>v.direct&&!pins[id]).map(([id,v])=><p key={id}>Будет убран, если не нужен другим модам • {v.file}</p>)}</div>
 <small>Обязательные зависимости с Modrinth установятся автоматически. Моды запускают сторонний код. Выбирай проверенных авторов.</small>
 <div className="row"><button disabled={busy} onClick={()=>L(null)}>Назад</button><button disabled={busy} onClick={()=>save(true)}>Установить и играть</button><button className="primary" disabled={busy} onClick={()=>save(false)}>Сохранить и скачать</button></div></>:<>
 <div className="row"><input placeholder="Поиск на Modrinth" value={q} onChange={e=>{Q(e.target.value);P(0)}}/><select value={cat} onChange={e=>{C(e.target.value);P(0)}}>{Object.entries({'':'Все категории',optimization:'Оптимизация',adventure:'Приключения',magic:'Магия',technology:'Технологии',animals:'Животные',building:'Строительство',dimensions:'Измерения',rpg:'RPG',decoration:'Декор',library:'Библиотеки',utility:'Утилиты',worldgen:'Генерация',mobs:'Мобы',equipment:'Оружие и броня',management:'Управление', 'game-mechanics':'Механики', 'user-interface':'Интерфейс', 'storage':'Хранение', transportation:'Транспорт'}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
 <Files p={p}/><div className="chips">{keys.map(id=><button key={id} disabled={busy} onClick={()=>toggle(id)}>{picked[id]} ×</button>)}</div>
 <div className="scroll">{res?res.hits.length?res.hits.map(m=><label className="card" key={m.project_id}><input type="checkbox" disabled={busy} checked={!!picked[m.project_id]} onChange={()=>toggle(m.project_id,m.title)}/>{m.icon_url&&<img width="46" src={m.icon_url}/>}<div><b>{m.title}</b> · {m.author} · ↓ {m.downloads.toLocaleString('ru')}<small>{m.description}</small></div></label>):'Нет совпадений':!err&&'Загрузка каталога…'}</div>
 <div className="row"><button disabled={!page} onClick={()=>P(page-1)}>‹</button>{page+1} / {Math.ceil(res?.total_hits/20)||1}<button disabled={!res||(page+1)*20>=res.total_hits} onClick={()=>P(page+1)}>›</button><button className="primary" disabled={busy||(!keys.length&&!Object.keys(old).length)} onClick={review}>Сохранить выбор · {keys.length}</button></div></>}
 {busy&&<small>{list?status:'Получаю данные…'}</small>}{err&&<strong>{err}</strong>}</>
}
function Thumb({f,open}){
 const [src,S]=state(null),ref=useRef()
 effect(()=>{let observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){observer.disconnect();call('image',f).then(S).catch(()=>{})}});observer.observe(ref.current);return()=>observer.disconnect()},[])
 return <button ref={ref} onClick={open}>{src&&<img width="100%" src={src}/>}<small>{f.profile} · {f.name}</small></button>
}
function Shots({cfg,p,save}){
 const [all,A]=state([]),[id,I]=state(''),[full,F]=state(null),[reverse,R]=state(false)
 function reload(){call('images',{profiles:cfg.profiles.map(({id,name})=>({id,name}))}).then(A)}
 effect(()=>{reload();let t=setInterval(()=>{if(!document.hidden)reload()},5000);return()=>clearInterval(t)},[])
 let files=all.filter(f=>!id||f.id===id);if(reverse)files.reverse()
 const [size,Z]=state('')
 function step(n){const i=files.findIndex(f=>f.id===full.id&&f.name===full.name),f=files[(i+n+files.length)%files.length];if(f)call('image',{...f,full:true}).then(src=>F({...f,src}))}
 effect(()=>{const key=e=>{if(full&&['ArrowLeft','ArrowRight'].includes(e.key))step(e.key==='ArrowLeft'?-1:1)};window.addEventListener('keydown',key);return()=>window.removeEventListener('keydown',key)})
 return full?<><img className="full" onLoad={e=>Z(e.target.naturalWidth+"×"+e.target.naturalHeight)} onClick={e=>document.fullscreenElement?document.exitFullscreen():e.target.requestFullscreen()} src={full.src}/><div className="row"><button onClick={()=>F(null)}>Назад</button>{size}<button onClick={()=>step(-1)}>‹</button><button onClick={()=>step(1)}>›</button><button onClick={()=>call('image',{id:full.id,name:full.name,copy:true})}>Копировать</button><button onClick={()=>save({custom:full.src,wall:4})}>На фон</button><button onClick={async()=>{if(confirm('Переместить в корзину?')){await call('trash',{name:full.name,id:full.id});F(null);reload()}}}>В корзину</button></div></>:<><div className="row"><select onChange={e=>I(e.target.value)} value={id}><option value="">Все сборки</option>{cfg.profiles.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select><button onClick={()=>R(!reverse)}>{reverse?'Сначала старые':'Сначала новые'}</button><button onClick={()=>call('folder',{id:id||p.id,shots:true})}>Папка · {cfg.profiles.find(x=>x.id===(id||p.id)).name} ↗</button></div><div className="scroll grid">{files.length?files.map(f=><Thumb key={f.id+f.name} f={f} open={async()=>F({...f,src:await call('image',{...f,full:true})})}/>):'Скриншотов пока нет. Нажми F2 в игре.'}</div></>
}
function PortalLogin({user,setUser}){
 const [email,setEmail]=state(''),[token,setToken]=state(''),[sent,setSent]=state(false)
 const [waiting,setWaiting]=state(false),[message,setMessage]=state('')
 async function submit(){
  if(waiting)return
  setWaiting(true)
  try{
   const result=await call('portalLogin',{email,token:sent?token:''})
   if(result){setUser(result);setToken('');setSent(false);setMessage('')}
   else{setSent(true);setMessage('Введи код из письма')}
  }catch(e){setMessage(e.message.split('Error: ').pop())}
  finally{setWaiting(false)}
 }
 if(user)return <div className="row">Mafryata · {user.email}<button onClick={()=>setUser(null)}>Выйти</button></div>
 return <><h3>Аккаунт Mafryata</h3><small>Вход на время работы лаунчера. Вход Microsoft для Minecraft настраивается отдельно.</small>
 <input type="email" disabled={sent||waiting} placeholder="Почта с сайта Mafryata" value={email} onChange={e=>setEmail(e.target.value)}/>
 {sent&&<input placeholder="Код из письма" inputMode="numeric" value={token} onChange={e=>setToken(e.target.value)}/>}
 <button disabled={waiting||!email.trim()||(sent&&!token.trim())} onClick={submit}>{sent?'Войти':'Получить код'}</button>
 {sent&&<button disabled={waiting} onClick={()=>{setToken('');setSent(false);setMessage('')}}>Изменить почту</button>}
 <small role="status">{message}</small></>
}
function App({initial}){
 const [portalUser,setPortalUser]=state(null)
 const [cfg,C]=state(()=>({...initial,wall:initial.v3?initial.wall:5,dim:initial.v3?initial.dim:0,v3:true,skin:initial.skin==='assets/skin.png'&&!initial.v3?mascot:initial.skin})),[dialog,D]=state(''),[catalog,A]=state([]),[busy,B]=state(false),[logs,L]=state(['Готово к запуску']),[progress,P]=state(0),[name,N]=state(''),[nick,K]=state(''),[draft,T]=state(null),[error,E]=state('')
 const [update,U]=state(''),[percent,J]=state(null),[palette,H]=state(false),[query,Q]=state(''),[details,W]=state({}),[preview,V]=state(null),[section,X]=state('Оформление')
 const start=useRef(0)
 const p=cfg.profiles.find(v=>v.id===cfg.active)||cfg.profiles[0]
 const status=logs.at(-1),close=()=>{E('');D('')}
 const log=s=>L(prev=>[...prev.slice(-240),s])
 const save=x=>C(c=>({...c,...x}))
 const edit=x=>save({profiles:cfg.profiles.map(v=>v.id===p.id?{...v,...x}:v)})
 const open=x=>{E('');D(x)}
 const task=fn=>Promise.resolve().then(fn).catch(e=>{E(e.message);log(e.message)})
 effect(()=>{call('save',cfg).catch(e=>log(e.message))},[cfg])
 effect(()=>{if(dialog==='Сборки'||dialog==='Версия игры')Promise.all(cfg.profiles.map(async a=>[a.id,await call('details',{id:a.id})])).then(rows=>W(Object.fromEntries(rows)))},[dialog,cfg.profiles.length])
 effect(()=>{listen(v=>{if(v.update)U(v.update);if(v.percent!=null)J(v.percent);if(v.started)start.current=Date.now();if(v.log)log(v.log);if(v.started)log('Minecraft запущен');if(v.progress!=null)P(v.progress)})
 if(initial.auto!==false)call('update').catch(()=>{})
 task(()=>call('catalog').then(A))
 window.onunhandledrejection=e=>E(e.reason.message)
 window.onkeydown=e=>{if(e.key==='Escape')close()}
 },[])
 function play(target=p){
 close();B(true);log('Подготовка игры…')
 const {nickname,server,minimize,online,cid}=cfg
 start.current=0
 task(()=>call('play',{...target,nickname,server,minimize,online,cid,java:cfg.java,jvm:cfg.jvm,width:cfg.width,height:cfg.height,fullscreen:cfg.fullscreen}).then(log)).finally(()=>{
 if(start.current){const t=start.current;C(c=>({...c,profiles:c.profiles.map(a=>a.id===target.id?{...a,last:t}:a),times:{...c.times,[nickname]:(c.times?.[nickname]||0)+Date.now()-t}}))}
 P(0);B(false)})
 }
 
 function nav(s){
 V(null);Q('');if(s==='Главная')return close()
 if(s==='Сайт ↗')return call('site')
 if(s==='Моды'&&p.loader==='vanilla')s='Собрать сборку'
 if(s==='Собрать сборку'){T({...p,loader:p.loader==='vanilla'?'fabric':p.loader});N('')}
 open(s)
 }
 const versions=[...new Set([p.mc,...(details[p.id]?.versions||[]).filter(s=>/^\d+(\.\d+)+$/.test(s)),...catalog.filter(x=>(x.type==='release'||cfg.snapshots)&&x.id.includes(query)).map(x=>x.id)])]
 function variant(x,change){return <>
 <label>Версия Minecraft<select value={x.mc} onChange={e=>change({mc:e.target.value})}>{versions.map(v=><option value={v} key={v}>{v}{details[p.id]?.versions.includes(v)?' · установлена':''}</option>)}</select></label>
 <label>Загрузчик<select value={x.loader} onChange={e=>change({loader:e.target.value})}>{['vanilla','fabric','forge','neoforge','quilt'].map(l=><option key={l}>{l}</option>)}</select></label>
 <label>ОЗУ · {x.ram} ГБ<input type="range" min="1" max="16" value={x.ram} onChange={e=>change({ram:+e.target.value})}/></label></>}
 const check=(k,text)=><label>{text}<input type="checkbox" checked={!!cfg[k]} onChange={e=>save({[k]:e.target.checked})}/></label>
 const accent=cfg.accent|| (cfg.theme==='Purple'?'#ae36fe':colors[cfg.theme])||'#ae36fe'
 const pick=accent=>save({accent,recent:[accent,...(cfg.recent||[]).filter(c=>c!==accent)].slice(0,12)})
 const backdrop=cfg.wall===5?'assets/forest.png':cfg.wall===4?cfg.custom:'assets/'+cfg.wall+'.webp'
 const skin=preview||{skin:cfg.skin,slim:cfg.slim}
 const apply=()=>{save({...skin,skins:[skin,...(cfg.skins||[]).filter(s=>s.skin!==skin.skin)].slice(0,24)});V(null);close()}
 const accounts=cfg.accounts||[]
 const current={nickname:cfg.nickname,online:cfg.online,cid:cfg.cid,skin:cfg.skin,slim:cfg.slim}
 const choose=a=>save({...a,accounts:[current,...accounts.filter(b=>b.nickname!==a.nickname&&b.nickname!==current.nickname)]})
 const loader={vanilla:'Vanilla',fabric:'Fabric',forge:'Forge',neoforge:'NeoForge',quilt:'Quilt'}[p.loader]
 const active=dialog==='Собрать сборку'||dialog==='Версия игры'?'Сборки':dialog||'Главная'
 return <main className={cfg.motion===false?'still':''} style={{'--accent':accent,'--glass':(cfg.opacity??90)/100,'--scale':(cfg.scale||100)/100}}>
 <div className="bg" style={{backgroundImage:'url("'+backdrop+'")',filter:'blur('+(cfg.blurSize??(cfg.blur?5:0))+'px)',opacity:1-cfg.dim/100}}/>
 <nav><div className="brand"><svg viewBox="0 0 48 44"><defs><linearGradient id="l" x2="0" y2="1"><stop stopColor="#ffc0ff"/><stop offset="1" stopColor="#a536e0"/></linearGradient></defs><path fill="url(#l)" d="M1 42V10L10 2L24 16L38 2L47 10V42L36 35V19L24 31L12 19V35Z"/></svg><div>Mafryata<small>0.3.1</small></div></div>
 {navItems.map((s,i)=><button key={s} className={active===s?'selected':''} onClick={()=>nav(s)}><Icon i={i}/>{s}</button>)}</nav>
 <div className="drag"/>
 <div className="bar">{update&&<button disabled={percent!==null} className="primary" onClick={()=>task(async()=>{J(0);try{await call('downloadUpdate')}finally{J(null)}})}>{percent===null?'Обновить':percent+'%'}</button>}<button className="account" onClick={()=>nav('Профиль')}><Face skin={cfg.skin}/>{cfg.nickname} ﹀</button>{['min','max','exit'].map((op,i)=><button key={op} aria-label={['Свернуть','Развернуть','Закрыть'][i]} onClick={()=>call(op)}>{['−','▢','×'][i]}</button>)}</div>
 {!dialog?<><div className="social">{['site','discord','telegram'].map((op,i)=><button key={op} title={['Сайт','Discord','Telegram'][i]} onClick={()=>task(()=>call(op))}><Icon i={8+i}/></button>)}</div>
 {cfg.wall!==5&&<div className="title">MINECRAFT<small>JAVA EDITION</small></div>}
 <div className="player"><Avatar {...cfg}/></div>
 <button className="change" onClick={()=>nav('Гардеробная')}><Icon i={1}/>Сменить скин</button>
 <div className="launch">
 <button className="status" title={error||status} onClick={()=>open('Журнал запуска')}><i style={{background:error?'#ff6786':busy?'#ffcf67':'#54ec50'}}/>{error||status}</button>
 <button className="version" onClick={()=>nav('Версия игры')}><span>▨</span>{loader} {p.mc}<b>﹀</b></button>
 <button className="play" disabled={busy} onClick={()=>play()}><svg viewBox="0 0 24 24"><path fill="white" d="M4 3Q4 0 7 2L21 10Q24 12 21 14L7 22Q4 24 4 21Z"/></svg>{busy?'Запуск…':'Играть'}</button>
 <small>Версия: {p.mc} ({loader})</small></div>
 {busy&&<progress value={progress} max={1}/>}</>:<article><div className={'panel '+(dialog==='Версия игры'?'compact':'')}><div className="row"><h2>{dialog}</h2><button onClick={close}>✕</button></div>
 {dialog==='Сборки'&&<><button className="primary" onClick={()=>nav('Собрать сборку')}>＋ Собрать сборку</button><div className="grid scroll">{cfg.profiles.map(a=><div key={a.id} className="instance"><img src={a.image||'assets/forest.png'}/><h3>{a.name}</h3><small>{a.loader} {a.mc} · {a.ram} ГБ · Моды {details[a.id]?.count??'…'}<br/>{a.last?new Date(a.last).toLocaleString('ru'):'Ещё не запускалась'}</small><button disabled={busy} onClick={()=>{save({active:a.id});play(a)}}>Играть</button><button onClick={()=>{save({active:a.id});nav('Версия игры')}}>Изменить</button><button onClick={()=>call('folder',{id:a.id,rootFolder:true})}>Папка</button></div>)}</div></>}
 {dialog==='Гардеробная'&&<div className="closet"><Avatar {...skin} motion={cfg.motion}/><div><h3>Локальный скин</h3><small>Вращай мышью и меняй масштаб колёсиком. Изменения видны в лаунчере.</small><button onClick={async()=>{const s=await call('choose',{skin:true});if(s)V({skin:s,slim:false})}}>Загрузить PNG</button><input value={nick} placeholder="Ник Java Edition" onChange={e=>K(e.target.value)}/><button onClick={()=>task(async()=>V(await call('skin',{name:nick||cfg.nickname})))}>Показать официальный скин</button>
 <label>Модель<select value={skin.slim?'Alex':'Steve'} onChange={e=>V({...skin,slim:e.target.value==='Alex'})}><option>Steve</option><option>Alex</option></select></label><button onClick={()=>V({skin:mascot,slim:false})}>Mafryata</button><button onClick={()=>V({skin:'assets/skin.png',slim:false})}>Стандартный</button>
 <h3>История</h3>{(cfg.skins||[]).map((s,i)=><span key={i}><button onClick={()=>V(s)}><Face skin={s.skin}/></button><button onClick={()=>save({skins:cfg.skins.filter((_,j)=>i!==j)})}>×</button></span>)}<p><button className="primary" onClick={apply}>Применить</button></p></div></div>}
 {dialog==='Моды'&&<Mods {...{p,play,status,close}}/>}
 {dialog==='Скриншоты'&&<Shots {...{cfg,p,save}}/>}
 {dialog==='Собрать сборку'&&<><input placeholder="Название новой сборки" maxLength={40} value={name} onChange={e=>N(e.target.value)}/><button onClick={async()=>{const image=await call('choose');if(image)T({...draft,image})}}>Выбрать обложку</button>{variant(draft,x=>T({...draft,...x}))}
 <button className="primary" disabled={!name.trim()||cfg.profiles.some(a=>a.name===name.trim())} onClick={()=>{const id=crypto.randomUUID();save({profiles:[...cfg.profiles,{...draft,last:null,id,name:name.trim()}],active:id});open(draft.loader==='vanilla'?'Версия игры':'Моды')}}>Создать {draft.loader!=='vanilla'&&'и выбрать моды'}</button>
 <h3>Мои сборки</h3>{cfg.profiles.map(a=><button key={a.id} onClick={()=>{save({active:a.id});close()}}>{a.name} · {a.mc} / {a.loader} {p.id===a.id&&'✓'}</button>)}</>}
 {dialog==='Версия игры'&&<><label>Сборка<select value={p.id} onChange={e=>save({active:e.target.value})}>{cfg.profiles.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
 <input placeholder="Поиск версии" value={query} onChange={e=>Q(e.target.value)}/>{check('snapshots','Показывать снапшоты')}{variant(p,async x=>{if(!x.ram&&Object.keys(await call('installed',p)).length)return E('В этой сборке есть моды. Для другой версии создай новую сборку.');edit(x)})}
 <button onClick={async()=>{const image=await call('choose');if(image)edit({image})}}>Обложка</button><button onClick={()=>nav('Моды')}>Управление модами</button><button onClick={()=>nav('Собрать сборку')}>Собрать сборку</button><button onClick={()=>call('folder',p)}>Открыть mods ↗</button><button onClick={close} className="primary">Готово</button></>}
 {dialog==='Настройки'&&<><div className="chips">{['Оформление','Minecraft','Лаунчер','О приложении'].map(s=><button key={s} className={section===s?'selected':''} onClick={()=>X(s)}>{s}</button>)}</div>
 {section==='Оформление'&&<>
 <label>Фон<select value={cfg.wall} onChange={e=>save({wall:+e.target.value})}>{[...walls,'Фиолетовый лес'].map((w,i)=><option key={i} disabled={i===4&&!cfg.custom} value={i}>{w}</option>)}</select></label>
 <button onClick={async()=>{let custom=await call('choose');if(custom)save({custom,wall:4})}}>Загрузить свой фон</button>
 {Object.entries({dim:['Затемнение',0,85,0],blurSize:['Размытие',0,20,0],opacity:['Непрозрачность панелей',40,100,90],scale:['Масштаб',85,115,100]}).map(([k,[s,min,max,d]])=><label key={k}>{s} · {cfg[k]??d}<input type="range" min={min} max={max} value={cfg[k]??d} onChange={e=>save({[k]:+e.target.value})}/></label>)}
 <label>Анимации<input type="checkbox" checked={cfg.motion!==false} onChange={e=>save({motion:e.target.checked})}/></label>
 <button onClick={()=>H(!palette)}>Палитра · {accent}</button>{palette&&<>
 <div className="palette">{Array.from({length:144},(_,i)=><button key={i} style={{background:'hsl('+i%24*15+' 90% '+(27+Math.floor(i/24)*11)+'%)'}} onClick={e=>{const rgb=getComputedStyle(e.target).backgroundColor.match(/\d+/g);pick('#'+rgb.map(v=>(+v).toString(16).padStart(2,'0')).join(''))}}/>)}</div>
 <div className="row"><input type="color" value={accent} onChange={e=>pick(e.target.value)}/><input key={accent} defaultValue={accent} maxLength="7" onBlur={e=>{if(/^#[a-f0-9]{6}$/i.test(e.target.value))pick(e.target.value)}}/><button onClick={()=>save({favorites:[...new Set([accent,...cfg.favorites||[]])]})}>В избранное</button><button onClick={()=>pick('#ae36fe')}>Сбросить цвет</button></div>
 {['favorites','recent'].map(k=><div key={k} className="palette">{k==='recent'?'Недавние':'Избранное'}{cfg[k]?.map(c=><button key={c} title={c} style={{background:c}} onClick={()=>pick(c)}/>)}</div>)}</>}</>}
 {section==='Minecraft'&&<><label>ОЗУ · {p.ram} ГБ<input type="range" min="1" max="16" value={p.ram} onChange={e=>edit({ram:+e.target.value})}/></label>
 <button onClick={async()=>{const java=await call('java');if(java)save({java})}}>{cfg.java||'Выбрать Java · сейчас автоматически'}</button>{cfg.java&&<button onClick={()=>save({java:''})}>Автоматически</button>}
 <div className="row">{['width','height'].map(k=><input key={k} type="number" min="320" max="8192" placeholder={k==='width'?'Ширина':'Высота'} value={cfg[k]||''} onChange={e=>save({[k]:e.target.value})}/>)}</div>
 {check('fullscreen','Полный экран')}{check('snapshots','Снапшоты')}<input placeholder="Дополнительные аргументы JVM" value={cfg.jvm||''} onChange={e=>save({jvm:e.target.value})}/><button onClick={()=>open('Сервер')}>Сервер · {cfg.server||'Не выбран'}</button><button onClick={()=>call('folder',{id:p.id,rootFolder:true})}>Открыть папку игры</button><small>Смена каталога для «{p.name}» оставляет миры и файлы в прежней папке. Можно вернуться к исходному пути.</small><button onClick={()=>task(async()=>E(await call('location',{id:p.id})))}>Выбрать новую пустую папку</button><button onClick={()=>task(async()=>E(await call('location',{id:p.id,reset:true})))}>Вернуть исходный путь</button></>}
 {section==='Лаунчер'&&<>{check('minimize','Сворачивать при запуске')}<label>Проверять обновления<input type="checkbox" checked={cfg.auto!==false} onChange={e=>save({auto:e.target.checked})}/></label><label>Запускать вместе с Windows<input type="checkbox" checked={!!cfg.startup} onChange={async e=>{const enabled=e.target.checked;await call('startup',{enabled});save({startup:enabled})}}/></label><button onClick={()=>task(async()=>{await call('cache');E('Кэш очищен')})}>Очистить кэш</button><button onClick={()=>open('Журнал запуска')}>Журнал запуска</button><button onClick={()=>{if(confirm('Сбросить оформление и параметры запуска?'))save({wall:5,accent:'#ae36fe',blurSize:0,dim:0,scale:100,opacity:90,motion:true,minimize:true,auto:true,snapshots:false,jvm:'',java:'',server:'',fullscreen:false,width:'',height:''})}}>Сбросить оформление и параметры запуска</button></>}
 {section==='О приложении'&&<><h3>Mafryata Launcher 0.3.1 · Mafrenok</h3><p>0.3.1 — Двойной щелчок по верхней части окна больше не разворачивает лаунчер.</p><p>0.3.0 — Фиолетовый лес, гардеробная, палитра и управление сборками.</p><p>0.2.1 — Исправления выбора версий и загрузки скинов.</p><button onClick={()=>call('repo')}>GitHub</button><button onClick={()=>task(async()=>E(await call('update')))}>Проверить обновления</button></>}
 <button className="primary" onClick={close}>Готово</button></>}
 {dialog==='Сервер'&&<><input placeholder="play.example.com:25565" value={cfg.server} onChange={e=>save({server:e.target.value.trim()})}/><button onClick={()=>save({server:''})}>Очистить адрес</button><button className="primary" onClick={close}>Сохранить</button></>}
 {dialog==='Профиль'&&<><PortalLogin user={portalUser} setUser={setPortalUser}/><div className="row"><Face skin={cfg.skin}/>{cfg.nickname} · {Math.floor((cfg.times?.[cfg.nickname]||0)/60000)} мин</div>{accounts.map((a,i)=><div className="row" key={i}><button onClick={()=>choose(a)}>{a.nickname}</button><button onClick={()=>save({accounts:accounts.filter((_,j)=>j!==i)})}>Удалить</button></div>)}<button onClick={()=>{const nickname=nick;if(/^[a-z0-9_]{3,16}$/i.test(nickname||'')&&nickname!==cfg.nickname&&!accounts.some(a=>a.nickname===nickname))choose({nickname,online:false,cid:'',skin:mascot,slim:false})}}>Добавить аккаунт</button><input placeholder="Ник нового аккаунта" value={nick} onChange={e=>K(e.target.value)}/><label>Локальный ник<input maxLength={16} value={cfg.nickname} onChange={e=>save({nickname:e.target.value})}/></label>{check('online','Войти через Microsoft при запуске')}{cfg.online&&<><small>Требуется Client ID зарегистрированного приложения Minecraft с адресом возврата http://localhost/. Вход через браузер при запуске.</small><input placeholder="Client ID" value={cfg.cid||''} onChange={e=>save({cid:e.target.value})}/></>}<button onClick={()=>nav('Гардеробная')}>Поменять скин</button><button onClick={close} className="primary">Сохранить</button></>}
 {dialog==='Ресурс-паки'&&<><details><summary>MafryataPVP · 1.8.9</summary>{Object.keys(colors).map(color=><button key={color} style={{color:colors[color]}} onClick={()=>task(async()=>{E('Загрузка…');E(await call('pack',{...p,color}))})}>Установить · {color}</button>)}</details><Packs {...{p,versions,task,E}}/></>}
 {dialog==='Журнал запуска'&&<pre>{logs.slice().reverse().join('\n')}</pre>}
 {error&&<strong>{error}</strong>}</div></article>}
 </main>
}
call('load').then(initial=>createRoot(document.getElementById('app')).render(<App initial={initial}/>)).catch(e=>document.body.textContent=e.message)

