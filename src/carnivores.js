import { Matrix4, Vector2, Vector3 } from 'three'
import { solver } from './joints.js'
import { clamp, makeFrame, makeSurface, mod, offset, orient, smooth, TAU } from './frame.js'

export const carnivoreActions=Object.freeze(['walk','stalk','trot','run','jump','sit','groom','sleep','idle'])
// Seconds per cycle, speed in body units, front and hind support fractions,
// same-side hind/fore offset, paw clearance. Walk has four separate beats.
// The faster gaits change the sequence of contacts as well as the speed.
const gaits={
  walk:[0.706,0.53,0.64,0.60,0.216,0.041],
  stalk:[1.18,0.212,0.719,0.687,0.232,0.026],
  trot:[0.496,1.02,0.434,0.429,0.5,0.056],
  run:[0.393,2.07,0.211,0.204,0.502,0.087]
}
const {sin,cos,hypot,sqrt,min,max}=Math
const v=p=>new Vector3().fromArray(p)
const interpolate=(a,b,u)=>a+(b-a)*u
const bell=(a,b,t)=>sin(Math.PI*clamp((t-a)/(b-a)))**2
const takeoff=0.96,cycle=3.64

// A small cyclic jump circuit for the study. A host-supplied path replaces
// horizontal travel. The actual flight uses constant vertical acceleration.
function traverse(t,flight) {
  const d=t-takeoff,lead=0.137,brake=0.163
  const whole=flight+(lead+brake)/2
  if(d<0) return max(0,d+lead)**2/(2*lead*whole)
  if(d<=flight) return (lead*0.5+d)/whole
  return 1-max(0,brake+flight-d)**2/(2*brake*whole)
}

export function makeCarnivore({model,ground=makeSurface(),path,activity='walk',phase=0}={}) {
  const fox=model.key==='red-fox'
  const anchors=model.anchors,scale=anchors.scale
  const hips=v(anchors.hips),chest=v(anchors.chest),neck=v(anchors.neck),head=v(anchors.head)
  const ears=anchors.ears.map(v),eyes=anchors.eyes.map(v),jaw=v(anchors.jaw)
  const legs=anchors.legs.map(l=>l.map(v))
  const half=hips.clone().lerp(chest,0.5)
  const tail=v(anchors.tail),link=anchors.tailLength/8
  const skin=Array.from({length:anchors.skin},()=>new Matrix4())
  const {delta,segment,elbow}=solver(skin)
  const paws=legs.map(()=>({position:new Vector3(),planted:false}))
  const pose=Object.assign(makeFrame(),{phase,skin,transforms:{body:new Matrix4()},paws,flight:0,rise:0})
  const hip=new Vector3(),rib=new Vector3(),skull=new Vector3(),scruff=new Vector3(),mid=new Vector3()
  const temp=new Vector3(),temp2=new Vector3(),target=new Vector3(),size=new Vector3(),hinge=new Vector3(),tip=new Vector3()
  const A=new Vector3(),B=new Vector3(),C=new Vector3(),D=new Vector3()
  const front=new Vector3(),across=new Vector3(),up=new Vector3(),world=new Vector3(),axis=new Vector3()
  const here=new Vector2(),next=new Vector2(),then=new Vector2(),prev=new Vector2()
  const defaultTravel=sqrt((fox?0.24:0.218)*scale*8/9.81)
  let travel=defaultTravel
  const distance=(fox?1.13:1.04)*scale*(ground.center?0.68:1)
  let mode,gait,time,heading,period,speed
  function route(t,out) {
    if(path) { path(t,out);return out }
    if(mode==='jump') {
      const n=Math.floor(t/cycle),f=traverse(mod(t,cycle),travel)
      const yaw=n*Math.PI/2
      return out.set((f-0.5)*cos(yaw)+0.5*sin(yaw),(f-0.5)*sin(yaw)-0.5*cos(yaw)).multiplyScalar(distance)
    }
    const r=ground.center?0.45:mode==='run'?1.59:mode==='trot'?1.06:0.68
    const a=phase+t*speed/r
    return out.set(r*sin(a),r*((ground.center?0:0.43)-cos(a))+(speed?0:0.57*r))
  }
  function direction(t) {
    if(!path) {
      if(mode==='jump') return (Math.floor(t/cycle)+smooth(2.07,cycle-0.08,mod(t,cycle)))*Math.PI/2
      return phase+t*speed/(ground.center?0.45:mode==='run'?1.59:mode==='trot'?1.06:0.68)
    }
    route(t-0.006,prev);route(t+0.006,next)
    return next.distanceToSquared(prev)>1e-12?Math.atan2(next.y-prev.y,next.x-prev.x):heading
  }
  // Evaluate the socket at the middle of stance, not under today's body.
  // This holds a paw at one point of the terrain for its complete contact.
  function support(t,x,z,out) {
    const a=direction(t),c=cos(a),s=sin(a)
    route(t,then)
    return ground.point(then.x+x*c-z*s,then.y+x*s+z*c,time,out)
  }
  function local(out,point) {
    temp.subVectors(point,pose.position)
    return out.set(temp.dot(pose.forward),temp.dot(pose.up),temp.dot(pose.across))
  }
  return function sample(frame) {
    time=frame.seconds
    travel=frame.jumpSeconds??defaultTravel
    if(!(Number.isFinite(travel)&&travel>0))throw new RangeError('Expected positive jump duration')
    mode=frame.gait??activity
    if(!carnivoreActions.includes(mode)) mode='walk'
    gait=gaits[mode]
    period=(gait?.[0]??1)*(fox?1.07:1)
    speed=(gait?.[1]??0)*scale/(fox?1.07:1)
    heading=frame.heading??phase
    route(time,here)
    heading=direction(time)
    const c=cos(heading),s=sin(heading)
    const x=here.x,z=here.y,dx=scale*0.106,dz=scale*0.068
    ground.point(x,z,time,pose.position)
    ground.point(x+dx*c,z+dx*s,time,front).sub(ground.point(x-dx*c,z-dx*s,time,temp))
    ground.point(x-dz*s,z+dz*c,time,across).sub(ground.point(x+dz*s,z-dz*c,time,temp))
    up.crossVectors(across,front)
    orient(pose,up,front)
    let weight=gait?clamp(frame.strideWeight??1):0
    if(path&&gait) weight*=smooth(0.00005,0.0016*scale,next.distanceTo(prev))
    const cycleAt=time/period+phase/TAU
    const beat=TAU*cycleAt
    const running=mode==='run',stalk=mode==='stalk'?1:0
    const nap=mode==='sleep'?1:0,groom=mode==='groom'?1:0
    const sit=mode==='sit'||groom?1:0,rest=sit+nap
    const jumping=mode==='jump'
    const jumpTime=jumping?(frame.jumpPhase==null?mod(time,cycle)-takeoff:frame.jumpPhase*travel):-3
    const f=jumpTime/travel
    const lift=smooth(-0.15,0.017,jumpTime)
    const land=smooth(travel-0.03,travel+0.164,jumpTime)
    const airborne=lift*(1-land)
    const prep=bell(-0.49,0.035,jumpTime),brace=bell(travel-0.01,travel+0.315,jumpTime)
    const rise=4.905*max(0,jumpTime*(travel-jumpTime))
    const breath=sin((nap?2.32:3.37)*time+phase)
    const run=running?weight:0
    const dip=clamp(frame.lookDown??0)
    const crouch=smooth(0.25,1,dip)*(1-0.8*brace)*(1-airborne)
    const bob=(running?0.018*cos(beat-2.56):-(mode==='trot'?0.009:0.0044)*cos(beat*2-1.42))*weight
    const h=-model.foot+scale*(0.0017*breath+bob-0.043*stalk-0.017*run-0.076*sit-0.119*nap
      -0.07*prep-0.053*brace+0.01*airborne-0.031*crouch)+rise
    pose.position.addScaledVector(pose.up,h)
    pose.seconds=time
    pose.rise=rise
    pose.state=jumping?(jumpTime< -0.47?'watching':jumpTime<0?'crouching':f<0.44?'launch':f<1?'reaching':
      jumpTime<travel+0.32?'landing':'watching'):mode
    pose.action=({walk:'Walking',stalk:'Stalking',trot:'Trotting',run:'Running',sit:'Sitting',sleep:'Sleeping',groom:'Grooming',idle:'Listening',
      watching:'Watching',crouching:'Crouching',launch:'Leaping',reaching:'Reaching',landing:'Landing'})[pose.state]
    // Pelvis and scapula move out of phase. Use the horizontal body frame
    // for the pads, leaving the back and the neck free to flex independently.
    const nod=airborne*(0.36-0.98*smooth(0.024,1.13,f))+0.08*prep-0.19*brace
    const pitch=nod+0.655*sit-0.064*stalk+0.15*run*sin(beat-0.32)-.19*crouch
    const twist=0.051*weight*sin(beat+0.23)
    const fold=0.022*run*sin(beat-1.89)
    const wide=(0.108-fold)*scale
    hip.set((-0.012+0.019*sit)*scale-cos(pitch)*wide,hips.y-sin(pitch)*wide,-twist*wide)
    rib.set((-0.012-0.02*sit)*scale+cos(pitch)*wide,chest.y+sin(pitch)*wide+0.002*breath*scale,twist*wide)
    mid.copy(hip).lerp(rib,0.5)
    mid.y+=scale*(0.007*rest+0.013*(prep+brace)+0.011*run*sin(beat-1.93))
    const slope=Math.atan2(rib.y-hip.y,rib.x-hip.x)+0.019
    delta(0,hips,hip,twist,-twist,slope*0.77+0.12*run*cos(beat))
    delta(1,half,mid,0,-twist,slope,size.set(1-fold*6,1+0.012*breath,1+0.01*breath))
    delta(2,chest,rib,-twist,twist,slope*0.7-0.096*run*cos(beat))
    const wash=groom*(0.5+0.5*sin(7.14*time+phase))
    const search=sin(1.37*time+phase)*0.43+0.57*sin(0.82*time-0.24)
    const interest=jumping?1-airborne:1-weight
    const look=(frame.lookYaw??((0.07+0.38*interest)*search))*(1-nap)-nap*0.82-groom*0.32
    const reach=airborne*(0.015+0.022*smooth(0,0.5,f))
    scruff.copy(neck).applyMatrix4(skin[2])
    skull.copy(rib)
    skull.x+=scale*(0.08-0.051*sit+0.015*stalk+reach-0.018*nap-0.016*wash-0.012*dip)
    skull.y+=scale*(0.046+0.041*sit-0.064*nap-0.047*stalk-0.066*airborne-0.092*dip
      -0.045*groom-0.018*wash-0.004*sin(beat*2)*weight+0.006*interest*sin(1.92*time))
    skull.z-=scale*(0.039*sin(look)+0.026*nap-0.022*groom)
    const neckYaw=look*0.48
    const neckAngle=Math.atan2(skull.y-rib.y,skull.x-rib.x)-0.521
    scruff.copy(rib).lerp(skull,0.428)
    scruff.y-=0.003*scale
    delta(3,neck,scruff,0,neckYaw,neckAngle*0.68)
    const gaze=-0.031-0.079*stalk-0.26*nap-0.35*groom-0.29*wash-0.57*dip-0.109*airborne+
      0.04*sin(time*2.7+phase)*interest+0.02*weight*cos(beat*2)
    delta(4,head,skull,0.084*search*interest+0.36*nap,look,gaze)
    const blink=nap?1:max(0.54*wash,bell(0.1,0.267,mod(time+phase+1.54,4.173)),bell(2.1,2.27,mod(time+phase,7.621)))
    for(let i=0;i<2;i++) {
      const side=i*2-1
      const twitch=bell(0,0.263,mod(time+1.37*i+phase,3.892))
      const pull=stalk*0.25+airborne*0.34+nap*0.24
      delta(5+i,ears[i],ears[i],-side*(0.041+0.23*twitch+pull),-0.41*look+side*0.13*twitch,0.092*sin(1.4*time+i)+pull).premultiply(skin[4])
      delta(7+i,eyes[i],eyes[i],0,0,0,size.set(1,1-0.943*blink,1)).premultiply(skin[4])
    }
    delta(9,jaw,jaw,0,0,-0.16*wash-0.14*run-0.106*(frame.bite??0)).premultiply(skin[4])
    // The tail is an eight-link chain. Each tangent is evaluated at a
    // delayed phase. Maintain length and lift the tip clear of the ground.
    hinge.copy(tail)
    tip.copy(hinge).applyMatrix4(skin[0])
    for(let i=0;i<8;i++) {
      const u=(i+0.5)/8
      const quiet=fox?(-0.54+0.33*u):(-0.17+1.12*u+0.57*sin(1.13*time-u*3.04+phase))
      const trail=interpolate(quiet,-0.16-0.18*cos(Math.PI*u),max(stalk,run,.877*crouch))
      // The traced tail base overtakes the pelvis during the descent.
      // Its tip follows with a lag instead of rotating as a single rod.
      const lag=smooth(-.21,1,f-.37*u)
      const spring=fox?.31+.37*sin(f*Math.PI-u*2.26):
        .821+1.244*lag-.618*u+.281*sin(f*3.56-3.49*u)
      const follow=smooth(-.147+.045*u,.048+.064*u,jumpTime)*
        (1-smooth(travel-.053+.062*u,travel+.172+.072*u,jumpTime))
      let pitch=interpolate(trail,spring,follow*(fox?.76:1))
      pitch=interpolate(pitch,-0.76+0.89*u,rest)
      const wave=(fox?0.16:0.257)*sin(2.62*time-3.8*u+phase)+0.12*weight*sin(beat-3.5*u)
      const yaw=wave*(1-0.79*rest)+rest*(0.2+3.18*smooth(-0.12,0.87,u))
        +(fox?0.23:0.47)*u*u*sin(time*4.43-u*2.75)
      const clearance=scale*(fox?0.049:0.018)
      pitch=max(pitch,Math.asin(clamp((clearance-h-tip.y)/link,-1,1)))
      target.set(-cos(yaw)*cos(pitch),sin(pitch),sin(yaw)*cos(pitch)).multiplyScalar(link).add(tip)
      temp.copy(hinge)
      temp.x-=link
      segment(10+i,hinge,temp,tip,target)
      tip.copy(target)
      hinge.copy(temp)
    }

    for(let i=0;i<4;i++) {
      const [a,b,c0,d]=legs[i],fore=i<2,side=i%2?1:-1,id=18+i*4
      A.copy(a).applyMatrix4(skin[fore?2:0])
      const pad=paws[i],sole=d.y-model.foot
      let roll=0,flex=0,planted=true
      const strideX=d.x+(fore?0.005:0.009)*scale*weight
      const strideZ=d.z*(1-0.09*weight)
      if(gait&&weight>0) {
        const duty=gait[fore?2:3]
        const lag=running?(i%2?(fore?-0.115:0.119):0):(i%2?0.5:0)
        const u=mod(cycleAt+lag+(fore?0:gait[4]),1)
        const t=time+(duty*0.5-u)*period
        support(t,strideX,strideZ,world)
        planted=u<=duty
        let lift=0
        if(!planted) {
          const s=(u-duty)/(1-duty)
          const swing=smooth(0,1,s)
          support(t+period,strideX,strideZ,target)
          world.lerp(target,swing)
          const wave=sin(s*Math.PI)
          const profile=wave**1.25*(1+(fore?0.23:0.177)*cos(Math.PI*s))
          lift=gait[5]*scale*profile*(fore?1:0.88)
          flex=sin(Math.PI*s)**1.37
          roll=-0.71*bell(-0.12,0.743,s)+0.154*bell(0.567,1.04,s)
          world.addScaledVector(pose.across,side*0.012*scale*wave)
        }
        local(D,world)
        // A quieter gait lowers the paw arc. Lerping a planted paw back
        // to the body instead would tow that foot along the ground.
        D.y+=sole+lift*weight
        roll*=weight
        flex*=weight
      } else if(jumping) {
        const leave=fore?-0.159-0.015*side:0
        const touch=travel+(fore?0.009*side:0.105+0.012*side)
        const base=time-jumpTime-takeoff
        const before=smooth(leave,leave+0.14,jumpTime)
        const after=smooth(touch-0.134,touch,jumpTime)
        const extend=smooth(-0.025,travel*0.78,jumpTime)
        const heel=fore?0.109*scale:-0.106*scale
        planted=jumpTime<=leave||jumpTime>=touch
        if(planted) {
          if(jumpTime<=leave) support(base+0.45,heel,d.z,world)
          else {
            // Turn in a sequence of planted diagonal pairs with distinct
            // heel lifts. The last station is also the next jump's first.
            const turn=clamp((time-base-2.07)/(cycle-2.15),0,1)*3
            const step=min(2,Math.floor(turn))
            const lag=i===1||i===2?0.44:0.018
            const u=clamp((turn-step-lag)/0.532)
            const a=base+2.07+step*(cycle-2.15)/3
            support(a,heel,d.z,world)
            support(a+(cycle-2.15)/3,heel,d.z,target)
            world.lerp(target,smooth(0,1,u))
            world.addScaledVector(pose.up,0.023*scale*bell(0,1,u))
            roll=-0.26*bell(0,0.7,u)
            planted=u===0||u===1
          }
          local(D,world)
          D.y+=sole
        } else {
          support(base+0.45,heel,d.z,world)
          local(D,world)
          D.y+=sole
          const launchFloor=D.y
          const tuck=bell(0.59,1.34,f)
          target.set((fore?0.051+0.096*extend:-0.163+0.132*tuck)*scale,
            (fore?-0.076-0.064*extend:-0.139+0.082*extend-0.041*tuck)*scale,0).add(A)
          D.lerp(target,before)
          support(base+2.07,heel,d.z,world)
          local(temp2,world)
          temp2.y+=sole
          D.lerp(temp2,after)
          D.y+=0.019*scale*(bell(0,1,before)+bell(0,1,after))
          D.y=max(D.y,interpolate(launchFloor,temp2.y,smooth(0,1,f)))
          flex=before*(1-after)
          roll=flex*(fore?-0.7+0.43*extend:-1.84+0.86*tuck)
        }
      } else {
        const px=fore?d.x-0.021*sit*scale+0.034*nap*scale:d.x+(0.076*sit+0.063*nap)*scale
        const pz=d.z*(1+0.63*nap+0.23*sit)
        support(time,px,pz,world)
        local(D,world)
        D.y+=sole
        if(groom&&i===1) {
          D.set(fox?0.25:0.229,fox?-0.012:0.002,0.014).multiplyScalar(scale).applyMatrix4(skin[4])
          D.y-=scale*(0.012+0.014*(1-wash))
          roll=0.42+0.21*wash
          planted=false
        }
      }
      // Move the scapula with the paw, then solve the elbow/knee between
      // the upper anchor and the carpus/hock. Tendons fold on the return.
      const excursion=D.x-A.x
      A.x+=clamp(excursion,-0.136*scale,0.136*scale)*(fore?0.285:0.116)
      A.y+=scale*(fore?0.008:0.003)*flex
      const shin=c0.distanceTo(d)
      const tilt=(fore?-0.34:-0.44)-flex*(fore?0.34:0.26)+
        clamp(-excursion/scale*(fore?4.6:3.37),-0.64,1.02)+rest*(fore?-0.38:-0.69)
      C.set(shin*sin(tilt),shin*cos(tilt),c0.z-d.z).add(D)
      const reach=a.distanceTo(b)+b.distanceTo(c0)
      if(A.distanceTo(C)>reach*0.975) {
        axis.subVectors(A,D).setLength(shin).add(D)
        const targetDist=axis.distanceTo(A),dist=C.distanceTo(A)
        if(dist>targetDist+1e-7) C.lerp(axis,clamp((dist-reach*0.975)/(dist-targetDist)))
        C.sub(D).setLength(shin).add(D)
        if(A.distanceTo(C)>reach*1.019) A.lerp(C,1-reach*1.019/A.distanceTo(C))
      }
      elbow(a,b,c0,A,C,B,fore,side,rest,groom&&i===1)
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
