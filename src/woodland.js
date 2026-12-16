import { Matrix4, Vector2, Vector3 } from 'three'
import { clamp, makeFrame, makeSurface, mod, offset, orient, smooth, TAU } from './frame.js'
import { solver } from './joints.js'

const {sin,cos,min,max,sqrt}=Math
const v=p=>new Vector3().fromArray(p)
const pulse=(a,b,t)=>sin(Math.PI*clamp((t-a)/(b-a)))**2
const gaitTable={
  'brown-hare':[4.04,0.154,0.486],
  'wild-rabbit':[3.27,0.081,0.315],
  'red-squirrel':[2.78,0.091,0.256],
  hedgehog:[0.693,0,0.061]
}

export function makeWoodland({model,ground=makeSurface(),phase=0,path}={}) {
  const {key,anchors,foot}=model
  const squirrel=key==='red-squirrel',hog=key==='hedgehog',hare=key==='brown-hare'
  const [period,peak,step]=gaitTable[key],scale=anchors.scale
  const hips=v(anchors.hips),chest=v(anchors.chest),neck=v(anchors.neck),head=v(anchors.head)
  const half=hips.clone().lerp(chest,0.47),tail=v(anchors.tail)
  const ears=anchors.ears.map(v),eyes=anchors.eyes.map(v),brush=anchors.brush.map(v)
  const legs=anchors.legs.map(l=>l.map(v))
  const skin=Array.from({length:anchors.skin},()=>new Matrix4())
  const paws=legs.map(()=>({position:new Vector3(),planted:true}))
  const pose=Object.assign(makeFrame(),{phase,skin,transforms:{body:new Matrix4()},paws,rise:0,flight:0})
  const {delta,segment,elbow}=solver(skin)
  const flight=sqrt(8*peak/9.81)
  const radius=hog?0.218:squirrel?0.277:hare?0.691:0.416
  const yawStep=step/radius
  const here=new Vector2(),then=new Vector2(),before=new Vector2(),after=new Vector2()
  const front=new Vector3(),across=front.clone(),normal=front.clone(),temp=front.clone(),point=front.clone()
  const hip=front.clone(),rib=front.clone(),mid=front.clone(),skull=front.clone(),scruff=front.clone(),size=front.clone()
  const A=front.clone(),B=front.clone(),C=front.clone(),D=front.clone(),P=front.clone(),Q=front.clone()
  const target=front.clone(),desired=front.clone()
  let time=0,heading=0
  function turnAt(t) {
    const u=(t+phase*0.19)/period
    if(hog) return u*yawStep+phase
    const f=mod(t+phase*0.19,period)-0.765
    const toe=0.088,land=0.111,span=flight+0.5*(toe+land)
    const advance=f<0?max(0,f+toe)**2/(2*toe*span):f<=flight?(f+0.5*toe)/span:
      1-max(0,flight+land-f)**2/(2*land*span)
    return (Math.floor(u)+advance)*yawStep+phase
  }
  function route(t,out) {
    if(path){path(t,out);return out}
    const a=turnAt(t)
    return out.set(sin(a)*radius,radius*(0.78-cos(a)))
  }
  function face(t) {
    if(!path) return turnAt(t)
    route(t-0.007,before);route(t+0.007,after)
    return before.distanceToSquared(after)>1e-14?Math.atan2(after.y-before.y,after.x-before.x):heading
  }
  function support(t,d,out) {
    const a=face(t),c=cos(a),s=sin(a)
    route(t,then)
    return ground.point(then.x+c*d.x-s*d.z,then.y+s*d.x+c*d.z,time,out)
  }
  function local(out,world) {
    temp.subVectors(world,pose.position)
    return out.set(temp.dot(pose.forward),temp.dot(pose.up),temp.dot(pose.across))
  }
  return function sample(frame) {
    time=frame.seconds
    pose.seconds=time
    heading=frame.heading??phase
    route(time,here)
    heading=face(time)
    const {x,y:z}=here,c=cos(heading),s=sin(heading)
    const dx=scale*0.085,dz=scale*0.071
    ground.point(x,z,time,pose.position)
    ground.point(x+dx*c,z+dx*s,time,front).sub(ground.point(x-dx*c,z-dx*s,time,temp))
    ground.point(x-dz*s,z+dz*c,time,across).sub(ground.point(x+dz*s,z-dz*c,time,temp))
    normal.crossVectors(across,front)
    orient(pose,normal,front)
    const pace=path?smooth(1e-6,0.00029,before.distanceTo(after)):1
    const t=time+0.19*phase
    const interval=flight+.292
    const jump=path?mod(t,interval)-.158:mod(t,period)-.765
    const f=hog?0:jump/flight
    const boost=hog?0:pace
    const leap=boost*smooth(-0.109,0.071,jump)*(1-smooth(flight-0.026,flight+0.105,jump))
    const coil=boost*pulse(-0.303,0.03,jump),hit=boost*pulse(flight-0.043,flight+0.214,jump)
    const height=boost*max(0,4.905*jump*(flight-jump))
    const relax=path?1:1-smooth(-0.416,-0.21,jump)*(1-smooth(flight+0.155,flight+0.536,jump))
    const quiet=squirrel?relax*smooth(-0.69,0.3,sin(time*1.6+phase+0.48)):0
    const rise=quiet*(1-pace*Number(!!path))
    const sniff=(1-leap)*(0.5+0.5*sin(2.42*t+phase))**3
    const breath=sin(t*(hog?4.7:3.72))
    const cycle=TAU*t/period
    const heave=hog?-0.0032*cos(2*cycle)*pace:0
    const h=-foot+height+scale*(0.0016*breath+0.045*rise-0.027*coil-0.024*hit+heave)
    pose.position.addScaledVector(pose.up,h)
    pose.rise=height
    pose.state=hog?pace>0.1?'ambling':'sniffing':coil>0.034?'crouching':height>0.0005?'bounding':
      hit>0.022?'landing':rise>0.28?'watching':sniff>0.58?'sniffing':'listening'
    pose.action=({ambling:'Ambling',sniffing:'Sniffing',crouching:'Preparing to leap',bounding:'Bounding',
      landing:'Settling',watching:'Watching',listening:'Listening'})[pose.state]
    const pitch=(hog?0:leap*(0.35-0.782*smooth(-0.05,1,f))+0.097*coil-0.14*hit)+0.776*rise
    const wave=hog?0.047*pace*sin(cycle):0.015*sin(t*1.21)
    const length=chest.x-hips.x
    const arc=length*(1-cos(pitch))
    const reach=scale*(0.017*leap-0.011*coil-0.008*hit)
    hip.copy(hips)
    rib.copy(chest)
    hip.x+=0.43*arc-reach-0.036*scale*rise
    rib.x-=0.57*arc-reach+0.041*scale*rise
    hip.y-=0.46*length*sin(pitch)
    rib.y+=0.54*length*sin(pitch)
    hip.z-=wave*length*0.5
    rib.z+=wave*length*0.5
    mid.copy(hip).lerp(rib,0.47)
    mid.y+=scale*(0.012*coil+0.007*hit+0.0012*breath)
    delta(0,hips,hip,wave,-wave,pitch*0.84+0.144*leap)
    delta(1,half,mid,0,-wave,pitch,size.set(1+reach/scale*6.4,1+0.013*breath,1+0.012*breath))
    delta(2,chest,rib,-wave,-wave,pitch*0.711)
    const scan=(1-leap)*(sin(1.954*t+phase)*0.178+cos(0.928*t)*0.166)
    const yaw=frame.lookYaw??scan
    const lower=(frame.lookDown??sniff)*(hog?0.016:0.033)
    skull.subVectors(head,chest).add(rib)
    skull.x+=scale*(0.022*leap-0.048*rise+0.003*sniff)
    skull.y+=scale*(0.012*rise-0.037*leap-lower+0.003*sin((hog?11.2:6.23)*time))
    skull.z-=scale*0.057*sin(yaw)
    scruff.copy(neck).sub(chest).add(rib)
    scruff.x-=scale*(0.031*rise-0.01*leap)
    scruff.y-=scale*(lower*0.59+0.021*leap)
    scruff.z-=scale*0.024*sin(yaw)
    delta(3,neck,scruff,0,yaw*0.48,pitch*0.36-0.17*sniff)
    delta(4,head,skull,0.138*yaw,yaw,-lower*7.1+0.043*cos(time*6.54)-0.172*leap+0.049*rise)
    const blink=max(pulse(0,0.168,mod(time+phase+0.61,3.994)),pulse(0,0.18,mod(time+phase+0.71,7.263)))
    for(let i=0;i<2;i++) {
      const side=i*2-1,listen=pulse(0.006,0.437,mod(t+0.34+2.42*i,4.916))
      const fold=(hog?0:squirrel?0.365:hare?0.93:0.804)*leap
      delta(5+i,ears[i],ears[i],side*(0.081+0.074*sin(1.15*t+i)),0.13*sin(1.78*t+2*i)-yaw*0.63,
        fold+0.264*listen+(i?0.071:-0.105)+0.086*cos(2.36*t+i)).premultiply(skin[4])
      delta(7+i,eyes[i],eyes[i],0,0,0,size.set(1,1-0.96*blink,1)).premultiply(skin[4])
    }
    delta(9,head,head,0,0,-0.013-0.041*sniff*sin(time*17.96)).premultiply(skin[4])
    if(squirrel) {
      P.copy(tail).applyMatrix4(skin[0])
      for(let i=0;i<8;i++){
        const u=(i+1)/8
        const lag=max(0,leap-0.24*u*cos(7*t))
        const flick=pulse(1,1.67,mod(time-0.294*u+phase,2.77))
        const sweep=(0.106+0.224*u)*sin(t*3.48-2.27*u)+0.15*sin(t*1.49)
        const drift=0.093*sin(1.74*t-1.6*u)+0.45*flick+1.687*lag*(0.512+0.72*u)+0.071*rise
        delta(10+i,brush[i],P,sweep*0.367,-sweep,drift)
        Q.copy(brush[i+1]).applyMatrix4(skin[10+i])
        P.copy(Q)
      }
    } else {
      target.copy(tail).applyMatrix4(skin[0])
      delta(10,tail,target,0,0.07*sin(5*t),0.38*leap+0.14*pulse(0,0.314,mod(t,2.165)))
    }

    for(let i=0;i<4;i++){
      const left=i%2===0,sign=left?-1:1,fore=i<2,id=18+i*4
      const [a,b,c0,d]=legs[i],sole=d.y-foot
      A.copy(a).applyMatrix4(skin[fore?2:0])
      const pad=paws[i]
      let roll=0,flex=0,planted=true,ankle=0
      if(hog) {
        const u=mod(t/period+(fore?0:0.201)+(left?0.5:0),1),duty=0.66
        const base=time+(duty*0.5-u)*period
        support(base,d,point)
        if(u>duty&&pace>0.01) {
          const s=(u-duty)/(1-duty)
          flex=sin(Math.PI*s)**1.37*pace
          support(base+period,d,target)
          point.lerp(target,smooth(0,1,s))
          roll=-0.461*flex
          planted=false
        }
        local(D,point)
        D.y+=sole+scale*0.018*flex
      } else {
        const from=fore?-0.13+0.009*sign:0,to=fore?flight+0.009*sign:flight+0.104+0.006*sign
        const retreat=fore?0.024:0.042
        const base=time-jump
        const u=clamp((jump-from)/(to-from))
        const gather=smooth(0,fore?0.31:0.29,u),reach=smooth(fore?0.66:0.694,1,u)
        const air=gather*(1-reach)*pace
        // A host path can keep advancing during stance. Sample the
        // midpoint between the last landing and the next lift. This
        // station is the same on both sides of the cycle boundary.
        const stance=base+.5*(from+to-interval)
        support(path?pace>0?stance:time:base-.155,d,point)
        local(D,point)
        D.y+=sole
        if(air>0) {
          const extending=smooth(0.13,0.777,u)
          const draw=smooth(0.49,0.96,u)
          const dx=fore?-0.035+0.135*extending:-0.188+0.247*draw
          const dy=fore?-0.047-0.029*extending:-0.14+0.088*draw
          desired.set(dx*scale,dy*scale,sign*scale*0.005).add(A)
          D.lerp(desired,gather*pace)
          flex=air
          ankle=air*(1-draw)
          roll=air*(fore?-0.731+0.629*extending:-2.391+2.32*draw)
          planted=false
        }
        if(reach>0) {
          support(path?pace>0?stance+interval:time:base+flight+.156,d,point)
          local(desired,point)
          desired.y+=sole
          D.lerp(desired,reach)
        }
        D.y+=scale*retreat*(pulse(0,1,gather)+pulse(0,1,reach))*pace
        if(rise>0.001&&fore) {
          desired.set(0.068*scale,0.028*scale+0.005*sin(time*4.76+sign),sign*0.029*scale)
          D.lerp(desired,rise)
          flex+=rise
          roll-=0.36*rise
          planted=false
        }
      }
      const shin=d.distanceTo(c0)
      A.x+=clamp(D.x-A.x,-0.13*scale,0.13*scale)*(fore?0.19:0.067)
      const tilt=(fore?-0.45:hog?-0.436:-1.481)+
        (fore?-0.34:0.24)*flex+(fore?0:2.33*ankle)-clamp((D.x-d.x)/scale*2.7,-0.57,0.63)*(1-ankle)
      C.set(shin*sin(tilt),shin*cos(tilt),c0.z-d.z).add(D)
      const reach=a.distanceTo(b)+b.distanceTo(c0)
      if(A.distanceTo(C)>reach*0.984) {
        target.subVectors(A,D).setLength(shin).add(D)
        const best=target.distanceTo(A),dist=C.distanceTo(A)
        if(dist>best+1e-8) C.lerp(target,clamp((dist-reach*0.984)/(dist-best)))
        C.sub(D).setLength(shin).add(D)
        if(A.distanceTo(C)>reach*1.013) A.lerp(C,1-reach*1.013/A.distanceTo(C))
      }
      elbow(a,b,c0,A,C,B,fore,sign,1-leap,!!(fore&&rise>0.03))
      segment(id,a,b,A,B)
      segment(id+1,b,c0,B,C)
      segment(id+2,c0,d,C,D)
      delta(id+3,d,D,0,0,roll)
      pad.planted=planted
      offset(pad.position,pose,D.x,D.y-sole,D.z)
    }
    return pose
  }
}
