import {grid,oval,sweep,ease,tau,rgb} from './sculpt.mjs'

const {min,max,sin,cos,hypot,exp}=Math
const black=rgb(0x100f10),lid=rgb(0x221b18),wet=rgb(0x453636)
const upper=rgb(0x2c2321),warm=rgb(0x584132),sky=rgb(0xa6c1d9)

// Read the actual decimated cheek instead of guessing at its half width.
// These intersections are an authoring tool only. The runtime sees a
// single skinned mesh and never needs a raycaster or a collision model.
export function faceSurface(geometry,xMin,angle=0){
  const p=angle?geometry.attributes.position.clone():geometry.attributes.position,index=geometry.index.array
  if(angle){
    const c=cos(angle),s=sin(angle)
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i)
      p.setXYZ(i,c*x-s*z,p.getY(i),s*x+c*z)
    }
  }
  const rows=[]
  for(let i=0;i<index.length;i+=3){
    const a=3*index[i],b=3*index[i+1],c=3*index[i+2]
    const v=p.array,X=v[a],Y=v[a+1],Z=v[a+2]
    if(max(X,v[b],v[c])<xMin||max(Z,v[b+2],v[c+2])<=0)continue
    const bx=v[b]-X,by=v[b+1]-Y,cx=v[c]-X,cy=v[c+1]-Y
    const area=bx*cy-cx*by
    if(Math.abs(area)<1e-8)continue
    rows.push({X,Y,Z,x0:min(X,v[b],v[c]),x1:max(X,v[b],v[c]),
      y0:min(Y,v[b+1],v[c+1]),y1:max(Y,v[b+1],v[c+1]),
      a:cy/area,b:-cx/area,c:-by/area,d:bx/area,z1:v[b+2]-Z,z2:v[c+2]-Z})
  }
  return (x,y)=>{
    let z=0
    for(const f of rows){
      if(x<f.x0||x>f.x1||y<f.y0||y>f.y1)continue
      const u=(x-f.X)*f.a+(y-f.Y)*f.b
      if(u<-.00001||u>1.00001)continue
      const v=(x-f.X)*f.c+(y-f.Y)*f.d
      if(v<-.00001||u+v>1.00001)continue
      z=max(z,f.Z+f.z1*u+f.z2*v)
    }
    return z
  }
}

// The eye opening meets the orbital skin along a dark waterline.
// Only the inner part of the lid rides the blink control.
export function socket(root,{x,y,r,sign,id,far,surface,iris=0x87502c,fur=0x594238,cat=false,pupilWidth=.242,round=.77,slant=-.105,deep=false}) {
  const cols=far?7:deep?28:22,rows=far?2:deep?11:8
  const shade=rgb(iris),skin=rgb(fur)
  const X=(a,b)=>x+r*(a-b*slant)
  const Y=(a,b)=>y+r*(b+a*slant)
  function point(a,b,h){
    const u=X(a,b),v=Y(a,b)
    return [u,v,sign*(surface(u,v)+h*r)]
  }
  function opening(u,v,swell) {
    const d=cos(tau*v)
    const a=d*u,b=sin(tau*v)*(round-(deep?.247:.128)*d*d-.061*d)*u
    return point(a,b,swell)
  }
  const lens=grid(root,rows,cols,(u,v,put)=>{
    const a=cos(tau*v)*u,b=sin(tau*v)*u*round
    const h=deep?.049+(cat?.186:.244)*(1-u*u):.078+.315*(1-u*u)
    const d=hypot(a-.067,b+.054)
    const pupil=cat?hypot((a-b*slant-.043)/pupilWidth,(b+a*slant+.014)/.571):d/(deep?.393:.531)
    const glint=exp(-(((a-.212)/.126)**2+((b-.246)/.088)**2))
    const color=lid.clone().lerp(shade,deep?ease(.731,.489,d):ease(.814,.653,d))
    color.multiplyScalar((.772+.207*sin(87*v+6*u))*(1-(deep?.937:.667)*b))
    if(cat)color.lerp(lid,ease(.116,.791,b)*.571+.084*ease(.226,.668,d))
    color.lerp(black,ease(1.088,.734,pupil)*.994).lerp(black,ease(.876,1,u)*.758)
      .lerp(sky,ease(.116,.559,b)*.154).lerp(sky,glint*.745)
    put(...opening(u,v,h),color)
  },sign>0).mesh
  lens.userData.bone=id
  if(far)return
  const rim=grid(root,5,cols,(u,v,put)=>{
    const h=deep?(.086+.059*sin(tau*v))*(1-u)+.027*sin(u*Math.PI)-.022*u:
      (.13+.113*sin(tau*v)*.39)*(1-u)+.073*sin(u*Math.PI)
    const color=(sin(tau*v)>0?upper:wet).clone().lerp(warm,ease(.22,.487,u)*.398)
      .lerp(skin,ease(deep?.046:.214,deep?.832:1,u))
    put(...opening(1+(deep?.413:.596)*u,v,h),color,.913+.097*sin(v*13))
  },sign>0).mesh
  rim.userData.bind=(_p,i,b,m)=>{
    const t=Math.round(255*ease(0,1,Math.floor(i/cols)/5))
    b.push(id,4,0,0);m.push(255-t,t,0,0)
  }
  oval(root,point(.208,.248,cat?.179:deep?.243:.369),[.093*r,.068*r,.048*r],0xe9f3f5,6).userData.bone=id
  const tear=[point(.826,-.184,.113),point(1.074,-.068,.127),point(1.395,-.181,.037)]
  sweep(root,tear.map((p,i)=>[...p,[.112,.077,.013][i]*r]),6,4,0x44332f).mesh.userData.bone=4
}
