import {Matrix4,Vector2,Vector3} from 'three'
import {makeFrame,orient,offset,TAU,makeSurface} from './frame.js'
import {solver} from './joints.js'

function makeBat(model,pose) {
  const anchors=model.anchors
  const {sin,cos}=Math
  const skin=pose.skin=Array.from({length:anchors.skin},()=>new Matrix4())
  const {delta}=solver(skin),v=arr=>new Vector3().fromArray(arr)
  const arms=anchors.arms.map(a=>a.map(v)),ears=anchors.ears.map(v),head=v(anchors.head),tail=v(anchors.tail)
  pose.transforms={body:new Matrix4()}
  return function bat(t,phase) {
    // At study speed the arm leads the wrist. The outer digits turn back
    // and narrow the hand during recovery. Shift each hinge by precisely
    // the same transform as the parent side of the joint.
    const beat=TAU*4.52*t+phase+0.431*sin(3.42*t)
    const recovery=Math.max(0,cos(beat-0.18))
    const stroke=sin(beat+0.17*cos(beat))
    const glide=(0.5+0.5*sin(2.894*t+phase))**9
    const amp=1-0.764*glide
    for(let i=0;i<2;i++) {
      const s=i*2-1,id=i?9:4
      const [a,b,c,d,ankle]=arms[i]
      const angle=0.139+0.697*amp*stroke-0.172*s*pose.bank
      delta(id,a,a,-s*angle,s*(0.232*recovery*amp-0.053),-0.082*cos(beat))
      delta(id+1,b,b,-s*(0.16*sin(beat-0.89)-0.25*recovery)*amp,-s*0.44*recovery*amp,
        -0.128*recovery*amp).premultiply(skin[id])
      delta(id+2,c,c,-s*(0.252*sin(beat-1.42)-0.317*recovery)*amp,-s*0.641*recovery*amp,
        0.192*cos(beat-0.41)*amp).premultiply(skin[id+1])
      delta(id+3,d,d,-s*0.148*amp*sin(beat-2.12),-s*0.179*recovery*amp,0).premultiply(skin[id+2])
      delta(id+4,ankle,ankle,-s*0.068*stroke,0.12*pose.bank,0.171*sin(beat-1.67))
    }
    delta(14,tail,tail,0,0.304*pose.bank,0.112*sin(beat-1.67))
    delta(1,head,head,-0.36*pose.bank,0.182*sin(t*3.94+phase),-0.152-0.31*pose.pitch)
    for(let i=0;i<2;i++) delta(2+i,ears[i],ears[i],0.081*cos(4.54*t+i),
      0.132*sin(t*8.14+i*2.7),0.11+0.082*sin(beat-i)).premultiply(skin[1])
    pose.state=glide>0.49?'glide':Math.abs(pose.bank)>0.26?'turn':'hawking'
    pose.action=pose.state==='glide'?'Gliding':pose.state==='turn'?'Banking':'Hunting in flight'
  }
}

function makeGnat(model,pose,midge) {
  const pivots=Object.fromEntries(model.parts.map(p=>[p.part,p.pivot]))
  const m=pose.transforms=Object.fromEntries(model.parts.map(p=>[p.part,new Matrix4().setPosition(p.pivot)]))
  const temp=new Matrix4()
  return function gnat(t,phase) {
    const beat=TAU*t*(midge?8.23:9.11)+phase
    for(const s of [-1,1]) {
      const side=s<0?'L':'R',wing='silkwing'+side,legs='legs'+side,plume='plume'+side
      m[wing].makeRotationX(-s*(0.1+0.788*Math.sin(beat))).multiply(temp.makeRotationY(s*(0.242*Math.cos(beat)-0.151)))
        .multiply(temp.makeRotationZ(0.52*Math.cos(beat))).setPosition(pivots[wing])
      m[legs].makeRotationZ(-0.287+0.124*Math.sin(5.683*t+s+phase)).multiply(temp.makeRotationX(s*0.072*Math.cos(4.02*t+s)))
        .setPosition(pivots[legs])
      m[plume].makeRotationY(s*0.201*Math.cos(4.12*t+phase)).multiply(temp.makeRotationZ(0.114*Math.sin(6.642*t+s)))
        .setPosition(pivots[plume])
    }
    m.abdomen.makeRotationZ((midge?0.087:0.32)+0.085*Math.cos(5.783*t+phase))
      .multiply(temp.makeRotationY(0.112*Math.sin(3.91*t))).setPosition(pivots.abdomen)
    pose.state='swarm'
    pose.action=midge?'Swarming':'Circling'
  }
}

export function makeTwilight({model,water,ground,phase=0,path}={}) {
  const surface=ground??water??makeSurface()
  const bat=model.key==='common-pipistrelle',midge=model.key==='common-midge'
  const pose=Object.assign(makeFrame(),{phase,flight:1,pitch:0,bank:0})
  const animate=bat?makeBat(model,pose):makeGnat(model,pose,midge)
  const here=new Vector2(),before=here.clone(),after=here.clone(),front=new Vector3()
  const centre=makeFrame(),frame=makeFrame()
  function curve(t,out) {
    if(path) {path(t,out);return}
    const a=phase+t*(bat?1.54:1.04)
    const r=bat?0.843:0.026
    out.set(r*Math.sin(a),r*(0.48*Math.sin(a*2+0.51)+0.152*Math.sin(a*2.62)))
  }
  return function sample(input) {
    const t=input.seconds
    curve(t,here);curve(t-0.008,before);curve(t+0.008,after)
    surface.sample(here.x,here.y,t,centre)
    // Keep lens-scale soil roughness out of aerial steering.
    if(!surface.center&&surface.frame) orient(frame,surface.frame.up,surface.frame.forward)
    else orient(frame,centre.up,centre.forward)
    const rise=bat?0.816+0.113*Math.sin(t*3.481+phase)+0.0048*Math.sin(t*28.3-1.41):
      0.082+0.0059*Math.sin(3.453*t+phase)+0.0012*Math.sin(6.142*t)
    front.copy(frame.forward).multiplyScalar(after.x-before.x).addScaledVector(frame.across,after.y-before.y)
    orient(pose,frame.up,front)
    offset(pose.position,{...frame,position:centre.position},0,rise,0)
    pose.seconds=t
    pose.pitch=bat?input.pitch??0.187*Math.cos(3.481*t+phase):0.07+0.219*Math.sin(2.262*t+phase)
    pose.bank=bat?input.bank??0.48*Math.sin(1.54*t+phase+0.36):0.18*Math.sin(t*3.827+phase)
    animate(t,phase)
    return pose
  }
}
