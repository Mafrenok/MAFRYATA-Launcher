// Draw the wardrobe model once, even when WebGL is unavailable in Electron.
// The game receives only a transparent portrait, never the user's skin URL.
import { PlayerObject } from 'skinview3d'
import { loadSkinToCanvas } from 'skinview-utils'
import { Group, Vector3, CanvasTexture } from 'three'

const WIDTH=384, HEIGHT=576
function canvas(w,h) {
 const c=document.createElement('canvas')
 c.width=w; c.height=h
 return c
}

// Local mounting points use the model's coordinate system, in skin pixels.
// A hat follows the head. A cape follows the torso independently of the head.
export function equipmentSlots(player) {
 const make=(part,name,y,z)=>{
  let anchor=part.children.find(obj=>obj.name===name)
  if(!anchor){
   anchor=new Group()
   anchor.name=name
   anchor.position.set(0,y,z)
   part.add(anchor)
  }
  return anchor
 }
 return {
  hat:make(player.skin.head,'mafryata-hat',8.5,0),
  cape:make(player.skin.body,'mafryata-cape',6,-2.35)
 }
}

function buildPlayer(image,slim,equipment) {
 const source=canvas(64,64)
 loadSkinToCanvas(source,image)
 const player=new PlayerObject()
 player.backEquipment=null
 const skin=player.skin
 skin.modelType=slim?'slim':'default'
 skin.map=new CanvasTexture(source)
 const slots=equipmentSlots(player)
 for(const key of Object.keys(slots))if(equipment?.[key])slots[key].add(equipment[key].clone())
 player.rotation.set(.10,-.48,0,'XYZ')
 skin.head.rotation.set(.045,.13,-.032)
 skin.rightArm.rotation.set(-.13,0,-.065)
 skin.leftArm.rotation.set(.11,0,.085)
 skin.rightLeg.rotation.set(-.10,0,-.068)
 skin.leftLeg.rotation.set(.10,0,.068)
 player.updateMatrixWorld(true)
 return player
}

// Orthographic projection of the indexed 3D meshes. A depth buffer keeps
// outer skin details and the hands in front of the correct body parts.
function drawBody(player,scale=2) {
 const w=Math.round(WIDTH*scale),h=Math.round(HEIGHT*scale)
 const c=canvas(w,h), ctx=c.getContext('2d')
 const image=ctx.createImageData(w,h), out=image.data
 const depth=new Float32Array(w*h).fill(-Infinity)
 const textures=new Map(), meshes=[]
 player.traverseVisible(obj=>{if(obj.isMesh)meshes.push(obj)})
 meshes.sort((a,b)=>Number(a.material.transparent)-Number(b.material.transparent))
 for(const mesh of meshes) {
  const geo=mesh.geometry, {position,uv}=geo.attributes, idx=geo.index
  const tex=mesh.material.map?.image
  if(!tex||!idx)continue
  if(!textures.has(tex)) {
   const sampler=canvas(tex.width,tex.height).getContext('2d')
   sampler.drawImage(tex,0,0)
   textures.set(tex,sampler.getImageData(0,0,tex.width,tex.height).data)
  }
  const pixels=textures.get(tex)
  const vertices=Array.from({length:position.count},(_,i)=>{
   const p=new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld)
   return {x:w/2+p.x*15.2*scale,y:h*.503-p.y*15.2*scale,z:p.z,u:uv.getX(i)*tex.width,v:(1-uv.getY(i))*tex.height}
  })
  for(let i=0;i<idx.count;i+=3){
   const a=vertices[idx.getX(i)], b=vertices[idx.getX(i+1)], d=vertices[idx.getX(i+2)]
   const bx=b.x-a.x,by=b.y-a.y,dx=d.x-a.x,dy=d.y-a.y
   const area=bx*dy-dx*by
   if(area>=-1e-7)continue
   const normal=new Vector3().fromBufferAttribute(geo.attributes.normal,idx.getX(i)).transformDirection(mesh.matrixWorld)
   const key=Math.max(0,normal.z*.79-normal.x*.42+normal.y*.6)
   const shade=.64+.42*key
   const rim=Math.max(0,normal.x*.85-normal.z*.34)
   const left=Math.max(0,Math.floor(Math.min(a.x,b.x,d.x)))
   const right=Math.min(w,Math.ceil(Math.max(a.x,b.x,d.x)))
   const top=Math.max(0,Math.floor(Math.min(a.y,b.y,d.y)))
   const bottom=Math.min(h,Math.ceil(Math.max(a.y,b.y,d.y)))
   for(let y=top;y<bottom;y++)for(let x=left;x<right;x++){
    const px=x+.5-a.x,py=y+.5-a.y
    const m=(px*dy-py*dx)/area,n=(py*bx-px*by)/area,l=1-m-n
    if(Math.min(m,n,l)<-1e-7)continue
    const at=y*w+x,z=l*a.z+m*b.z+n*d.z
    if(z<=depth[at])continue
    const tx=Math.min(tex.width-1,Math.max(0,Math.floor(l*a.u+m*b.u+n*d.u)))
    const ty=Math.min(tex.height-1,Math.max(0,Math.floor(l*a.v+m*b.v+n*d.v)))
    const p=(ty*tex.width+tx)*4, alpha=pixels[p+3]/255
    if(!alpha)continue
    const index=4*at, old=out[index+3]/255*(1-alpha), opacity=alpha+old
    out[index]=((pixels[p]*shade+rim*27)*alpha+out[index]*old)/opacity
    out[index+1]=((pixels[p+1]*shade+rim*16)*alpha+out[index+1]*old)/opacity
    out[index+2]=((pixels[p+2]*(shade+.035)+rim*47)*alpha+out[index+2]*old)/opacity
    out[index+3]=opacity*255
    depth[at]=z
   }
  }
 }
 ctx.putImageData(image,0,0)
 return c
}

function compose(body) {
 const c=canvas(WIDTH,HEIGHT),ctx=c.getContext('2d')
 ctx.save()
 ctx.translate(WIDTH/2,532);ctx.scale(1,.19)
 const shadow=ctx.createRadialGradient(0,0,12,0,0,159)
 shadow.addColorStop(0,'rgba(13,6,36,.85)')
 shadow.addColorStop(.5,'rgba(25,14,61,.55)')
 shadow.addColorStop(1,'rgba(26,9,51,0)')
 ctx.fillStyle=shadow;ctx.fillRect(-162,-162,324,324)
 ctx.restore()
 ctx.shadowColor='rgba(18,8,45,.65)';ctx.shadowBlur=20;ctx.shadowOffsetY=6
 ctx.imageSmoothingQuality='high'
 ctx.drawImage(body,0,0,WIDTH,HEIGHT)
 return c.toDataURL('image/png')
}

let cached
export function menuPlayer(source,slim=false,equipment=null) {
 if(!source?.startsWith('data:image/png;base64,'))return Promise.resolve(null)
 if(!equipment && cached?.source===source && cached.slim===slim)return cached.result
 const result=(async()=>{
  const image=new Image()
  image.src=source
  await image.decode()
  if(image.width!==64||![32,64].includes(image.height))return null
  return compose(drawBody(buildPlayer(image,slim,equipment)))
 })().catch(()=>null)
 if(!equipment)cached={source,slim,result}
 return result
}

let turns
// Render each angle from the actual 3D skin with depth testing, once per skin.
export async function menuTurns(source,slim=false) {
 if(!source?.startsWith('data:image/png;base64,'))return null
 if(turns?.source===source&&turns.slim===slim)return turns.png
 try{
  const image=new Image()
  image.src=source
  await image.decode()
  if(image.width!==64||![32,64].includes(image.height))return null
  const model=buildPlayer(image,slim),sheet=canvas(1632,2040)
  const ctx=sheet.getContext('2d')
  for(let i=0;i<120;i++){
   if(i%12===0)await new Promise(done=>setTimeout(done,0))
   model.rotation.set(.1+(Math.floor(i/24)-2)*.31,-.48+i%24*Math.PI/12,0,'XYZ')
   model.updateMatrixWorld(true)
   ctx.drawImage(drawBody(model,136/384),i%12*136,Math.floor(i/12)*204)
  }
  const png=sheet.toDataURL('image/png')
  turns={source,slim,png}
  return png
 }catch{return null}
}
