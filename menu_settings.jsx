import React,{useEffect,useState} from 'react'
import {menuPlayer} from './menu_player.js'

// Same source rectangles and aspect ratio as the in-game layout.
function Sprite({x,y,w,h,u=0,v}) {
 return <svg x={x} y={y} width={w} height={h} viewBox={[u,v,w===129?608:w===85?400:4*w,w===129?100:w===85?72:4*h].join(' ')}>
   <image href="menu/controls.png" width="1672" height="676"/>
 </svg>
}
export default function MenuSettings({cfg,save,call,task,skin}){
 const [portrait,setPortrait]=useState(null)
 const show=cfg.showMenuPlayer!==false
 useEffect(()=>{
  let current=true
  setPortrait(null)
  if(show)menuPlayer(skin,cfg.slim).then(data=>{if(current)setPortrait(data)})
  return ()=>{current=false}
 },[show,skin,cfg.slim])
 const enabled=cfg.gameMenu!==false
 const custom=!!(cfg.gameImage && cfg.useGameImage)
 const choose=()=>task(async()=>{
   const image=await call('choose',{gameMenu:true})
   if(image)save({gameImage:image,useGameImage:true,gameMenu:true})
 })
 return <div className="menuSettings">
  <div className="menuPlayerPanel">
  <div className="menuPreview">
   <svg role="img" aria-label="Предпросмотр главного меню Mafryata" viewBox="0 0 480 270">
    <defs><linearGradient id="shade"><stop stopColor="#09061c" stopOpacity=".5"/><stop offset=".55" stopColor="#09061c" stopOpacity="0"/></linearGradient></defs>
    <image width="480" height="270" href={custom?cfg.gameImage:'menu/winter.jpg'} preserveAspectRatio="xMidYMid slice"/>
    <rect width="480" height="270" fill="url(#shade)"/>
    {show&&portrait&&<image href={portrait} x="304" y="43" width="136" height="204"/>}
    <Sprite x={10} y={10} w={85} h={15} v={598}/>
    <Sprite x={37} y={50} w={152} h={38} v={438}/>
    {[0,1,2,3].map(i=><Sprite key={i} x={37} y={109+i*27} w={129} h={21} v={108*i}/>)}
   </svg>
  </div>
   <label>Персонаж справа<input type="checkbox" disabled={!enabled} checked={show} onChange={e=>save({showMenuPlayer:e.target.checked})}/></label>
   <small>Зажми левую кнопку мыши на персонаже в игре и потяни для поворота. Скин выбирается в гардеробной. В обычном меню персонаж скрыт.</small>
  </div>
  <div className="menuTools">
   <label>Меню Mafryata<input type="checkbox" checked={enabled} onChange={e=>save({gameMenu:e.target.checked})}/></label>
   <small>{enabled?'Переключатель в левом верхнем углу игры возвращает обычное меню и обратно.':'При следующем запуске откроется стандартный интерфейс без переключателя.'}</small>
   <h3>Фон главного меню</h3>
   <button className="primary" onClick={choose}>Выбрать изображение…</button>
   <small>PNG, JPG или WebP. Лучше всего подойдёт горизонтальный кадр 16∶9.</small>
   <div className="menuChoices">
    <button aria-pressed={!custom} onClick={()=>save({useGameImage:false})}><img alt="" src="menu/winter.jpg"/>Зимний фон</button>
    {cfg.gameImage&&<button aria-pressed={custom} onClick={()=>save({useGameImage:true})}><img alt="" src={cfg.gameImage}/>Свой фон</button>}
   </div>
   {cfg.gameImage&&<button onClick={()=>save({gameImage:null,useGameImage:false})}>Убрать свой фон</button>}
   <small>Для всех сборок со следующего запуска игры. Фон лаунчера не изменится.</small>
  </div>
 </div>
}
