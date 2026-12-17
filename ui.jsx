import React,{useEffect as effect,useState as state,useRef} from 'react'
import {createRoot} from 'react-dom/client'
import {SkinViewer} from 'skinview3d'
const {call,listen}=window.bridge,colors={Purple:'#c4a3ff',Green:'#72e4aa',Blue:'#83c6ff',Pink:'#ffabd5',Red:'#ff8e90'},walls=['Аметист','Роща','Космос','Сияние','Свой фон']
function Avatar({skin,slim}){
 const ref=useRef()
 effect(()=>{try{
 const v=new SkinViewer({canvas:ref.current,width:350,height:390,skin:skin==='assets/skin.png'?require('./assets/skin.png'):skin,model:slim?'slim':'default'})
 v.controls.enablePan=false;v.playerObject.rotation.y=-.38;v.zoom=.86
 return ()=>v.dispose()
 }catch(e){console.warn(e)}},[skin,slim])
 return <canvas ref={ref}/>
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
 {done?<><h2>Сохранено в mods</h2><div className="scroll">{Object.values(old).map(v=><p key={v.file}>{v.direct?'✓ ':'Зависимость · '}{v.file}</p>)}</div><button className="primary" onClick={close}>Готово</button></>:list?<><h3>Шаг 2 из 2 · Выбери версии модов</h3><div className="scroll">{keys.map(id=><label className="card" key={id}><b>{picked[id]}</b><select value={pins[id]} onChange={e=>V({...pins,[id]:e.target.value})}>{list[id].map(v=><option value={v.id} key={v.id}>{v.name} · {v.type}</option>)}</select></label>)}
 {Object.entries(old).filter(([id,v])=>v.direct&&!pins[id]).map(([id,v])=><p key={id}>Будет убран, если не нужен другим модам • {v.file}</p>)}</div>
 <small>Обязательные зависимости с Modrinth установятся автоматически. Моды запускают сторонний код. Выбирай проверенных авторов.</small>
 <div className="row"><button disabled={busy} onClick={()=>L(null)}>Назад</button><button disabled={busy} onClick={()=>save(true)}>Установить и играть</button><button className="primary" disabled={busy} onClick={()=>save(false)}>Сохранить и скачать</button></div></>:<>
 <div className="row"><input placeholder="Поиск на Modrinth" value={q} onChange={e=>{Q(e.target.value);P(0)}}/><select value={cat} onChange={e=>{C(e.target.value);P(0)}}>{Object.entries({'':'Все категории',optimization:'Оптимизация',adventure:'Приключения',magic:'Магия',technology:'Технологии',decoration:'Декор',library:'Библиотеки',utility:'Утилиты',worldgen:'Генерация'}).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></div>
 <div className="chips">{keys.map(id=><button key={id} disabled={busy} onClick={()=>toggle(id)}>{picked[id]} ×</button>)}</div>
 <div className="scroll">{res?res.hits.length?res.hits.map(m=><label className="card" key={m.project_id}><input type="checkbox" disabled={busy} checked={!!picked[m.project_id]} onChange={()=>toggle(m.project_id,m.title)}/>{m.icon_url&&<img width="46" src={m.icon_url}/>}<div><b>{m.title}</b> · {m.author} · ↓ {m.downloads.toLocaleString('ru')}<small>{m.description}</small></div></label>):'Нет совпадений':!err&&'Загрузка каталога…'}</div>
 <div className="row"><button disabled={!page} onClick={()=>P(page-1)}>‹</button>{page+1} / {Math.ceil(res?.total_hits/20)||1}<button disabled={!res||(page+1)*20>=res.total_hits} onClick={()=>P(page+1)}>›</button><button className="primary" disabled={busy||(!keys.length&&!Object.keys(old).length)} onClick={review}>Сохранить выбор · {keys.length}</button></div></>}
 {busy&&<small>{list?status:'Получаю данные…'}</small>}{err&&<strong>{err}</strong>}</>
}
function Thumb({f,open}){
 const [src,S]=state(null),ref=useRef()
 effect(()=>{let observer=new IntersectionObserver(([e])=>{if(e.isIntersecting){observer.disconnect();call('image',f).then(S).catch(()=>{})}});observer.observe(ref.current);return()=>observer.disconnect()},[])
 return <button ref={ref} onClick={open}>{src&&<img width="100%" src={src}/>}<small>{f.profile} · {f.name}</small></button>
}
function Shots({cfg,p}){
 const [all,A]=state([]),[id,I]=state(''),[full,F]=state(null),[reverse,R]=state(false)
 function reload(){call('images',cfg).then(A)}
 effect(reload,[])
 let files=all.filter(f=>!id||f.id===id);if(reverse)files.reverse()
 return full?<><img className="full" src={full.src}/><div className="row"><button onClick={()=>F(null)}>Назад</button>{full.name}<button onClick={async()=>{if(confirm('Переместить в корзину?')){await call('trash',{name:full.name,id:full.id});F(null);reload()}}}>В корзину</button></div></>:<><div className="row"><select onChange={e=>I(e.target.value)} value={id}><option value="">Все сборки</option>{cfg.profiles.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select><button onClick={()=>R(!reverse)}>{reverse?'Сначала старые':'Сначала новые'}</button><button onClick={()=>call('folder',{id:id||p.id,shots:true})}>Папка · {cfg.profiles.find(x=>x.id===(id||p.id)).name} ↗</button></div><div className="scroll grid">{files.length?files.map(f=><Thumb key={f.id+f.name} f={f} open={async()=>F({...f,src:await call('image',{...f,full:true})})}/>):'Скриншотов пока нет. Нажми F2 в игре.'}</div></>
}
function App({initial}){
 const [cfg,C]=state(initial),[dialog,D]=state(''),[catalog,A]=state([]),[busy,B]=state(false),[logs,L]=state(['Готово к запуску']),[progress,P]=state(0),[name,N]=state(''),[nick,K]=state(''),[draft,T]=state(null),[error,E]=state('')
 const p=cfg.profiles.find(v=>v.id===cfg.active)
 const status=logs.at(-1),close=()=>D('')
 const log=s=>L(prev=>[...prev.slice(-240),s])
 const save=x=>C(c=>({...c,...x}))
 const edit=x=>save({profiles:cfg.profiles.map(v=>v.id===p.id?{...v,...x}:v)})
 const open=x=>{E('');D(x)}
 const task=fn=>Promise.resolve().then(fn).catch(e=>{E(e.message);log(e.message)})
 effect(()=>{call('save',cfg).catch(e=>log(e.message))},[cfg])
 effect(()=>{listen(v=>{if(v.log)log(v.log);if(v.started)log('Minecraft запущен');if(v.progress!=null)P(v.progress)})
 task(()=>call('catalog').then(A))
 window.onunhandledrejection=e=>E(e.reason.message)
 window.onkeydown=e=>{if(e.key==='Escape')close()}
 },[])
 function play(){
 close();B(true);log('Подготовка игры…')
 const {nickname,server,minimize,online,cid}=cfg
 task(()=>call('play',{...p,nickname,server,minimize,online,cid}).then(log)).finally(()=>{P(0);B(false)})
 }
 const buttons=['Главная','Моды','Собрать сборку','Скриншоты','Ресурс-паки','Сайт ↗']
 function nav(s){
 if(s==='Главная')return close()
 if(s==='Сайт ↗')return call('site')
 if(s==='Моды'&&p.loader==='vanilla')s='Собрать сборку'
 if(s==='Собрать сборку'){T({...p,loader:p.loader==='vanilla'?'fabric':p.loader});N('')}
 open(s)
 }
 const versions=[...new Set([p.mc,...catalog.filter(x=>x.type==='release'||cfg.snapshots).map(x=>x.id)])]
 function variant(x,change){return <>
 <label>Версия Minecraft<select value={x.mc} onChange={e=>change({mc:e.target.value})}>{versions.map(v=><option key={v}>{v}</option>)}</select></label>
 <label>Загрузчик<select value={x.loader} onChange={e=>change({loader:e.target.value})}>{['vanilla','fabric','forge','neoforge','quilt'].map(l=><option key={l}>{l}</option>)}</select></label>
 <label>ОЗУ · {x.ram} ГБ<input type="range" min="1" max="16" value={x.ram} onChange={e=>change({ram:+e.target.value})}/></label></>}
 const check=(k,text)=><label>{text}<input type="checkbox" checked={!!cfg[k]} onChange={e=>save({[k]:e.target.checked})}/></label>
 const avatar=<Avatar key={cfg.skin.slice(-60)+cfg.slim} {...cfg}/>
 const wall=i=>save({wall:(i+(cfg.custom?5:4))%(cfg.custom?5:4)})
 const backdrop=cfg.wall===4?cfg.custom:'assets/'+cfg.wall+'.webp'
 return <main style={{'--accent':colors[cfg.theme]}}>
 <div className="bg" style={{backgroundImage:'url("'+backdrop+'")',filter:cfg.blur?'blur(5px)':'',opacity:1-cfg.dim/100}}/>
 <header><b><i>М</i> Mafryata</b>{buttons.map(s=><button key={s} onClick={()=>nav(s)} className={s==='Главная'?'active':''}>{s}</button>)}<button className="gear" onClick={()=>open('Настройки')}>⚙</button><button className="user" onClick={()=>open('Профиль')}>{cfg.nickname} ⌄</button></header>
 <section><div><h4>JAVA EDITION</h4><h1>Minecraft</h1><button className="status" onClick={()=>open('Журнал запуска')}>●　{status}</button>
 <div className="walls"><button onClick={()=>wall(cfg.wall-1)}>‹</button><button onClick={()=>wall(cfg.wall+1)}>›</button> {walls[cfg.wall]}</div></div>
 <aside>{avatar}<div className="ring"/><button onClick={()=>open('Поменять скин')}>Поменять скин</button></aside></section>
 <footer><button onClick={()=>open('Версия игры')}><small>{p.name} · {p.loader}</small>{p.mc} ⌄</button><button onClick={()=>open('Сервер')}><small>Сервер</small>{cfg.server||'Не выбран'} ⌄</button><button onClick={()=>open('Журнал запуска')}>›_</button><button className="primary" disabled={busy} onClick={play}>{busy?'Запущено':'▶　Играть'}</button></footer>
 {busy&&<progress value={progress} max={1}/>}
 {dialog&&<article onMouseDown={e=>{if(e.target===e.currentTarget)close()}}><div className={'panel '+(['Моды','Скриншоты','Журнал запуска'].includes(dialog)?'wide':'')}><div className="row"><h2>{dialog}</h2><button onClick={close}>✕</button></div>
 {dialog==='Моды'&&<Mods {...{p,play,status,close}}/>}
 {dialog==='Скриншоты'&&<Shots {...{cfg,p}}/>}
 {dialog==='Собрать сборку'&&<><input placeholder="Название новой сборки" maxLength={40} value={name} onChange={e=>N(e.target.value)}/>{variant(draft,x=>T({...draft,...x}))}
 <button className="primary" disabled={!name.trim()||cfg.profiles.some(a=>a.name===name.trim())} onClick={()=>{const id=crypto.randomUUID();save({profiles:[...cfg.profiles,{...draft,id,name:name.trim()}],active:id});open(draft.loader==='vanilla'?'Версия игры':'Моды')}}>Создать {draft.loader!=='vanilla'&&'и выбрать моды'}</button>
 <h3>Мои сборки</h3>{cfg.profiles.map(a=><button key={a.id} onClick={()=>{save({active:a.id});close()}}>{a.name} · {a.mc} / {a.loader} {p.id===a.id&&'✓'}</button>)}</>}
 {dialog==='Версия игры'&&<><label>Сборка<select value={p.id} onChange={e=>save({active:e.target.value})}>{cfg.profiles.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
 {check('snapshots','Показывать снапшоты')}{variant(p,async x=>{if(!x.ram&&Object.keys(await call('installed',p)).length)return E('В этой сборке есть моды. Для другой версии создай новую сборку.');edit(x)})}
 <button onClick={()=>nav('Собрать сборку')}>Собрать сборку</button><button onClick={()=>call('folder',p)}>Открыть mods ↗</button><button onClick={close} className="primary">Готово</button></>}
 {dialog==='Настройки'&&<><label>Затемнение · {cfg.dim}%<input type="range" max="75" value={cfg.dim} onChange={e=>save({dim:+e.target.value})}/></label>
 {check('blur','Размытие фона')}{check('minimize','Сворачивать при запуске')}<label>ОЗУ · {p.ram} ГБ<input type="range" min="1" max="16" value={p.ram} onChange={e=>edit({ram:+e.target.value})}/></label>
 <div className="row">{Object.keys(colors).map(k=><button key={k} onClick={()=>save({theme:k})} style={{background:colors[k],color:'#151221'}}>{cfg.theme===k?'✓':'　'}</button>)}</div>
 <button onClick={async()=>{let custom=await call('choose');if(custom)save({custom,wall:4})}}>Загрузить свой фон</button>
 <button onClick={()=>task(async()=>E(await call('update')))}>Обновить · v0.2.1</button><button className="primary" onClick={close}>Готово</button></>}
 {dialog==='Сервер'&&<><input placeholder="play.example.com:25565" value={cfg.server} onChange={e=>save({server:e.target.value.trim()})}/><button onClick={()=>save({server:''})}>Очистить адрес</button><button className="primary" onClick={close}>Сохранить</button></>}
 {dialog==='Профиль'&&<><label>Локальный ник<input maxLength={16} value={cfg.nickname} onChange={e=>save({nickname:e.target.value})}/></label>{check('online','Войти через Microsoft при запуске')}{cfg.online&&<><small>Требуется Client ID зарегистрированного приложения Minecraft с адресом возврата http://localhost/. Вход через браузер при запуске.</small><input placeholder="Client ID" value={cfg.cid||''} onChange={e=>save({cid:e.target.value})}/></>}<button onClick={()=>open('Поменять скин')}>Поменять скин</button><button onClick={close} className="primary">Сохранить</button></>}
 {dialog==='Поменять скин'&&<><div className="avatar">{avatar}</div><div className="row"><input placeholder="Ник Java Edition" value={nick} onChange={e=>K(e.target.value)}/><button onClick={()=>task(async()=>save(await call('skin',{name:nick||cfg.nickname})))}>Найти скин</button></div>
 {check('slim','Узкие руки')}<button onClick={async()=>{const skin=await call('choose',{skin:true});if(skin)save({skin})}}>Загрузить PNG</button><small>Скин виден только в лаунчере</small><button className="primary" onClick={close}>Готово</button></>}
 {dialog==='Ресурс-паки'&&<><h3>MafryataPVP · 1.8.9</h3>{Object.keys(colors).map(color=><button key={color} style={{color:colors[color]}} onClick={()=>task(async()=>{E('Загрузка…');E(await call('pack',{...p,color}))})}>Установить · {color}</button>)}</>}
 {dialog==='Журнал запуска'&&<pre>{logs.slice().reverse().join('\n')}</pre>}
 {error&&<strong>{error}</strong>}</div></article>}
 </main>
}
call('load').then(initial=>createRoot(document.getElementById('app')).render(<App initial={initial}/>)).catch(e=>document.body.textContent=e.message)
