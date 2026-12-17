import { CatmullRomCurve3, Color, Group, Matrix4, Mesh, MeshStandardMaterial, Quaternion, TubeGeometry, Vector3 } from 'three'
import { makeFrame } from '../src/frame.js'
import { makeBird } from '../src/birds.js'

// Birds use a larger fixture so the globe can contain a flight circuit at
// real scale. Surface charts stay in metres and the same wind axes apply.
function scaled(chart,scale) {
  function sample(x,z,t,out=makeFrame()) {
    chart.sample(x/scale,z/scale,t,out)
    out.position.multiplyScalar(scale)
    return out
  }
  return {sample,point(x,z,t,out){return chart.point(x/scale,z/scale,t,out).multiplyScalar(scale)}}
}
const V=(...x)=>new Vector3(...x)
export function makeBranch() {
  const branch=new Group()
  const timber=new MeshStandardMaterial({vertexColors:true,roughness:0.94})
  function wood(points,r,thin=false) {
    const curve=new CatmullRomCurve3(points.map(p=>V(...p)))
    const g=new TubeGeometry(curve,thin?11:50,r,thin?7:15)
    const p=g.attributes.position
    const rgb=[],tint=new Color(),oak=new Color(0x513523),ash=new Color(0x997655)
    const centre=new Vector3(),q=new Vector3()
    for(let i=0;i<p.count;i++){
      q.fromBufferAttribute(p,i)
      const u=g.attributes.uv.getX(i),v=g.attributes.uv.getY(i)
      curve.getPointAt(u,centre)
      const stripe=Math.sin(47*v+3*Math.sin(7*u))+0.55*Math.cos(91*v-11*u)
      tint.copy(oak).lerp(ash,0.5+0.29*stripe+0.13*Math.sin(i*1.83))
      const outside=Math.min(1,Math.max(0,(Math.abs(q.z)-0.125)*4))
      q.lerp(centre,(thin?0.84*u:0.22*u*outside)+stripe*0.044*outside)
      p.setXYZ(i,q.x,q.y,q.z)
      rgb.push(...tint)
    }
    const a=p.clone()
    a.array.set(rgb)
    g.setAttribute('color',a)
    g.computeVertexNormals()
    const node=new Mesh(g,timber)
    node.castShadow=node.receiveShadow=true
    branch.add(node)
  }
  wood([[-1.85,-0.38,1.53],[-0.7,-0.18,0.62],[-0.25,-0.106,0.299],
    [-0.036,-0.085,0.119],[0,-0.085,0],[0.045,-0.085,-0.119],[0.45,-0.176,-0.49],[1.82,-0.19,-1.63]],0.085)
  wood([[-0.494,-0.14,0.455],[-0.8,0.011,0.45],[-1.2,0.091,0.19]],0.048,true)
  wood([[0.363,-0.158,-0.41],[0.593,-0.084,-0.481],[0.848,0.031,-0.496]],0.027,true)
  return branch
}
export function aviary(plot,scale) {
  const ground=scaled(plot.ground,scale),air=scaled(plot.air,scale),water=scaled(plot.water,scale)
  const socket=makeFrame(),matrix=new Matrix4()
  const branch=makeBranch()
  plot.root.add(branch)
  const eye=new Vector3(), inverse=new Quaternion()
  function update(entry,activity,t,macro) {
    const rest=activity==='perch',wet=activity==='swim'||activity==='wade'
    plot.root.scale.setScalar(scale)
    plot.focus('',macro,{motion:wet?'skate':activity==='ground'?'walk':'bird'})
    plot.flower.root.visible=false
    plot.reed.root.visible=false
    branch.visible=rest
    if (rest) {
      ground.sample(0,0,t,socket)
      socket.position.addScaledVector(socket.up,0.82)
      inverse.copy(plot.root.quaternion).invert()
      branch.position.copy(socket.position).applyQuaternion(inverse).divideScalar(scale)
      branch.quaternion.setFromRotationMatrix(matrix.makeBasis(socket.forward,socket.up,socket.across))
        .premultiply(inverse)
      branch.scale.setScalar(entry.length/scale)
    }
  }
  return {ground,air,water,branch,update,socket,scale,
    cull:position=>plot.cullLand(eye.copy(position).divideScalar(scale))}
}

export function birdFlight(model,site,activity) {
  const flock=activity==='flock'
  // Match the endpoints, heading and speed at both ends of a flush.
  // Keep the wings moving over a patch several spans across.
  const orbit=site.glade&&(activity==='flush'||activity==='flight'||flock)
  const period=activity==='flush'?14.15:16
  const path=orbit?(t,out)=>{
    const a=4*Math.PI*t/period
    const radius=site.scale*(flock?1.57:3.021)
    return out.set(radius*Math.sin(a),-radius*Math.cos(a))
  }:undefined
  const samplers=Array.from({length:flock?18:1},(_,i)=>makeBird({model,path,
    activity:flock?'flight':activity,phase:i*2.39996323,
    ground:activity==='flight'||flock?site.air:site.ground,water:site.water,perch:()=>site.socket}))
  const poses=[], span=model.span
  function evaluate(frame) {
    const leader=poses[0]=samplers[0](frame)
    if(flock) for(let j=1;j<samplers.length;j++){
      const bird=poses[j]=samplers[j](frame)
      const t=frame.seconds,a=j*2.39996323
      const inner=j<7,ring=inner?1.286:2.617
      const phi=(inner?j/6:(j-7)/11+0.053)*Math.PI*2+0.169*Math.sin(t*0.682+Number(inner))
      const x=ring*Math.cos(phi)+0.097*Math.sin(1.42*t+a)
      const z=ring*Math.sin(phi)+0.098*Math.cos(t*1.17+a)
      bird.up.copy(leader.up)
      bird.forward.copy(leader.forward).addScaledVector(leader.across,0.118*Math.sin(1.452*t+a)).normalize()
      bird.across.crossVectors(bird.forward,bird.up)
      bird.bank=leader.bank*0.74+0.107*Math.cos(a+t*1.52)
      bird.position.copy(leader.position).addScaledVector(leader.forward,x*span)
        .addScaledVector(leader.across,span*z).addScaledVector(leader.up,span*0.31*Math.sin(a+t*1.22))
    }
    if(flock) leader.action='Flock flight'
    return leader
  }
  return {poses,evaluate}
}
