import * as T from 'three'
import { ease, grid, metres, mix, oval, part, pi, profile, rgb, sat, sweep, tau } from './sculpt.mjs'

const floor=-13.6,coal=0x171719,gold=0xf6b700
const trunk=[[-52,-3.9,1,1],[-45,-2.62,8.52,9.24],[-36,-1.69,10.45,12.81],
  [-26,-1.46,10.94,13.43],[-10,-0.83,11.86,14.61],[5,-0.72,12.35,15.71],
  [19,-0.18,11.97,14.41],[28,0.16,11,13.91],[34,0.68,9.86,12.67],
  [41,1.51,8.76,11.32],[49,2.38,6.52,8.61],[52,2.38,0,0]]
const cranium=[[30,1,0,0],[35,1.94,8.58,10.73],[41,2.26,9.33,13.04],
  [47,2.72,10.26,14.84],[54,2.98,10.72,15.18],[60,2.76,10.08,14.74],
  [66,2.37,8.28,13.16],[70,2.12,6.32,10.13],[72.31,2.17,4.18,7.23],[73.52,2.26,0,0]]
// The curve is carried into the tail at rest. The two caudal bones
// propagate an additional low-amplitude wave during the walk.
const rump=[[-94,-9.41,1.23,1.94,-8.51],[-89,-8.36,3.98,4.16,-5.24],
  [-81,-7.21,5.08,5.42,-1.41],[-69,-5.22,6.26,6.74,2.13],
  [-55,-3.65,7.89,8.39,2.73],[-45,-2.58,8.42,9.46,0],[-34,-1.71,7.95,9.64,0]]
const tip=[[-130,-12.69,0,0,-13.7],[-119,-12.14,1.17,1.28,-17.71],
  [-108,-11.43,2.22,2.35,-16.22],[-98,-10.07,3.19,3.46,-11.57],
  [-89,-8.36,3.96,4.18,-5.24],[-84,-7.58,2.71,3.12,-2.84]]

const marks={
  body:[
    [0.163,0.88,0.061,0.45],[0.219,-0.79,0.061,0.38],[0.281,0.41,0.064,0.45],
    [0.332,-0.592,0.073,0.52],[0.361,0.772,0.044,0.29],[0.448,0.663,0.059,0.406],
    [0.483,-0.669,0.042,0.324],[0.546,-0.273,0.047,0.419],[0.566,0.819,0.056,0.511],
    [0.623,-0.785,0.04,0.53],[0.655,0.358,0.049,0.363],[0.741,0.633,0.041,0.333],
    [0.761,-0.432,0.051,0.374],[0.432,1.51,0.022,0.162],[0.348,-1.58,0.032,0.18],
    [0.291,1.496,0.043,0.18],[0.588,-1.337,0.023,0.191],[0.639,1.427,0.019,0.174],
  ],
  head:[[0.257,0.26,0.031,0.22],[0.342,-0.094,0.039,0.199],[0.478,0.842,0.053,0.33],
    [0.49,-0.908,0.061,0.326],[0.623,0.387,0.041,0.213],[0.686,-0.428,0.046,0.252],
    [0.597,1.743,0.027,0.154],[0.636,-1.689,0.029,0.17]],
  tail:[[0.244,0.182,0.061,0.576],[0.392,0.711,0.041,0.464],
    [0.521,-0.502,0.078,0.62],[0.621,0.563,0.052,0.51],[0.734,-0.273,0.041,0.411]],
  tip:[[0.253,0.292,0.066,0.714],[0.481,0.39,0.055,0.625],[0.69,-0.327,0.062,0.516]],
}

function skin(g,partName,path,rows,cols){
  const {far,fire}=g
  const root=g[partName]
  const flank=partName==='body',head=partName==='head'
  const top=rgb(fire?0x17171a:0x202127),belly=rgb(0x302c2c),paint=rgb(0)
  function point(u,a,raise=0){
    const [x,y,ry,rz,z=0]=profile(path,u)
    const ny=Math.cos(a),nz=Math.sin(a)
    const indent=flank?0.68*Math.max(0,Math.cos(x*0.945+ny*0.719))**9*
      ease(0.351,0.923,Math.abs(nz))*ease(33,22,Math.abs(x)):0
    const pebble=far?0:0.067*Math.sin(x*5.53+7*a)*Math.cos(43*a-0.48*x)
    const d=raise+pebble-indent
    const lift=head?1.39*Math.exp(-((x-59)**2*0.041+(Math.abs(nz)-0.58)**2*15.61)):0
    return [x,y+ny*Math.max(0.027,ry+d+lift),z+nz*Math.max(0.022,rz+d)]
  }
  grid(root,far?Math.ceil(rows/4.2):rows,far?11:cols,(u,v,put)=>{
    const a=tau*v
    paint.copy(top).lerp(belly,ease(-0.2,-0.91,Math.cos(a)))
    if(fire&&far) for(const [x,b,w,h] of marks[partName]){
      const angle=Math.atan2(Math.sin(a-b),Math.cos(a-b))
      if(((u-x)/w)**2+(angle/h)**2<1.6) paint.set(gold)
    }
    put(...point(u,a),paint,0.9+0.17*Math.sin(131*u+11*a)*Math.sin(32*a-46*u))
  })
  if(fire&&!far){
    // Parametric skin markings keep irregular, rounded edges even with a
    // modest body mesh. They are flattened into that same joint on export.
    for(const [i,[x,b,w,h]] of marks[partName].entries()){
      grid(root,4,16,(t,v,put)=>{
        const angle=v*tau
        const r=(0.003+t*0.997)*(1+0.138*Math.sin(3*angle+i)+0.085*Math.sin(4*angle+0.551*i)+0.057*Math.cos(8*angle-i))
        const u=x+w*r*Math.cos(angle)
        const a=b+h*(r*Math.sin(angle)+0.315*r*Math.cos(angle))
        put(...point(u,a,0.166+0.045*t),gold,0.991+0.046*Math.sin(angle*5.9+t)-0.105*t**4)
      },true)
    }
  }
}

function face(g,s) {
  const {far,head,fire}=g
  const yellow=fire?gold:0x2a292c
  const eye=[60.1,9.76,10.36*s]
  oval(head,[58.64,8.75,9.96*s],[5.3,4.51,4.36],yellow,far?6:14)
  oval(head,eye,[3.57,3.74,3.66],0x111016,far?8:17)
  if(far) return
  oval(head,[61.38,10.11,12.75*s],[2.28,2.41,1.266],fire?0x533719:0x342a1d,14,[0,0.566*s,0])
  oval(head,[61.68,10.26,13.293*s],[2.112,2.091,1.041],0x06080a,12,[0,0.566*s,0])
  oval(head,[62.06,11.55,14.031*s],[0.494,0.46,0.37],0xfffaeb,7)
  const gland=fire?0xeaab09:0x1f1f22
  oval(head,[46.8,9.46,10.44*s],[8.46,3.28,4.37],gland,16,[s*0.353,-0.237*s,0.149])
  for(let i=0;i<12;i++){
    const u=i/12,a=1.44+u*2.83
    oval(head,[40.84+12.83*u,11.16+1.231*Math.sin(2.94*u)+0.39*Math.cos(i*22.3),
      s*(11.218+1.86*Math.cos(a*2.141))],[0.312,0.269,0.326],0x151011,5)
  }
  oval(head,[69.42,7.5,s*6.19],[0.753,0.412,0.568],0x010407,7)
  const jaw=[]
  for(let i=0;i<=15;i++){
    const u=mix(0.378,1,i/15),[x,y,ry,rz]=profile(cranium,u)
    const q=-0.221-0.171*Math.sin(u*pi)
    jaw.push([x,y+q*ry,s*(Math.sqrt(1-q*q)*rz+0.15),0.282])
  }
  sweep(head,jaw,19,4,0x08070b)
}

function foot(g,s,front) {
  const {root,far,fire,anchors,scale}=g
  const shoulder=[front?28:-34,-0.27,12*s]
  const joint=(front?'fore':'hind')+(s<0?'Left':'Right')
  const leg=part(root,joint,shoulder),x=front?36:-33
  const wrist=[x,-11.23,31*s]
  const arr=front?
    [[...shoulder,4.78],[24,0.64,18*s,4.88],[22.31,-0.177,22.64*s,4.13],[23.74,-2.61,25.39*s,3.98],
      [28.93,-6.49,28.34*s,3.9],[...wrist,2.18],[x+2.86,-12.1,32*s,1.49]]:
    [[...shoulder,5.51],[-31.1,-0.138,17*s,5.84],[-24.5,-1.16,22.41*s,5.06],[-23.15,-3.3,25.6*s,4.48],
      [-26.2,-6.56,28.1*s,4.12],[...wrist,2.58],[x-1.11,-12.02,33.42*s,1.58]]
  sweep(leg,arr,far?8:24,far?6:11,(u,v)=>fire&&(
    ((u-0.384)/0.109)**2+0.686*Math.cos(2*tau*v+5.73*u)<0.416||
    ((u-0.677)/0.063)**2+0.46*Math.cos(tau*v)<0.387)?gold:coal)
  const n=front?4:5
  for(let i=0;i<n;i++){
    const t=i/(n-1),a=mix(front?-0.441:0.293,front?1.384:2.398,t)
    const length=front?[7.12,10.36,9.3,6.12][i]:[7.24,10.81,10.73,9.13,6.42][i]
    const tx=x+length*Math.cos(a)+(front?2.16:-0.07),tz=31+length*Math.sin(a)+2.36
    const base=x+(front?1.58:0.1)+Math.cos(a)*2.71
    const z=31+1.93*Math.sin(a)
    const path=[[base,-11.813,z*s,1.16],[mix(base,tx,0.42),-12.1,mix(z,tz,0.481)*s,0.974],
      [mix(base,tx,0.831),floor+0.882,mix(z,tz,0.769)*s,0.736],[tx,floor+0.474,tz*s,0.453],
      [tx+Math.cos(a)*0.561,floor+0.364,(tz+Math.sin(a)*0.56)*s,0.05]]
    sweep(leg,path,far?3:6,far?3:5,coal)
    if(i===2) anchors[joint+'Toe']=metres([tx,floor,tz*s]).map(v=>v*scale)
  }
  anchors[joint+'Shoulder']=metres(shoulder).map(v=>v*scale)
}

export function buildSalamander(key,far=false){
  if(!['fire-salamander','alpine-salamander'].includes(key)) throw new RangeError('Unknown salamander')
  const fire=key==='fire-salamander',scale=fire?1:0.617
  const root=new T.Group(),anchors={}
  const g={root,anchors,scale,far,fire,body:part(root,'body'),head:part(root,'head',[37,1.69,0]),
    tail:part(root,'tail',[-42,-2.66,0]),tip:part(root,'tip',[-89,-8.36,-5.24])}
  skin(g,'body',trunk,71,41)
  skin(g,'head',cranium,42,38)
  skin(g,'tail',rump,27,25)
  skin(g,'tip',tip,17,17)
  for(const s of [-1,1]) {
    face(g,s)
    foot(g,s,false)
    foot(g,s,true)
  }
  for(const joint of root.children) {
    joint.position.multiplyScalar(scale)
    joint.children[0].position.multiplyScalar(scale)
    joint.children[0].scale.multiplyScalar(scale)
    anchors[joint.name]=joint.position.toArray()
  }
  anchors.tailTip=metres([-130,-12.69,-13.7]).map(v=>v*scale)
  anchors.tailBase=anchors.tail
  return {root,foot:floor*0.001*scale,span:0.206*scale,fit:0.202*scale,focus:[-0.026*scale,0,0],anchors}
}
