import { Color, Vector3, MathUtils } from 'three'

const black=0x18161c,orange=0xe86920,ivory=0xecece7
const pi=Math.PI
const V=(x,y,z=0)=>new Vector3(x,y,z)
const cubic=(t,a,b,c,d)=>b+0.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))

// The body and neck share a deep root hidden inside the breast. All
// proportions here are fractions of the stretched bird's total length.
export function swanBody(q) {
  const {length:L,body,sheet,joint,far,neckRoot}=q
  const neck=joint('neck',neckRoot.toArray()),air=joint('neckAir')
  // Each station has a centre, two radii and a tangent angle. The last
  // chest ring and the first neck ring are identical. A shear at this
  // horizontal ring can move the poll without opening the joint.
  const torso=[
    [-0.338,0.008,0.001,0.001,0],[-0.274,0.002,0.056,0.054,0],
    [-0.186,0.0,0.103,0.103,0],[-0.047,-0.009,0.137,0.147,0],
    [0.055,-0.012,0.135,0.152,0.068],
  ]
  const join=[0.178,0.101,0.078,0.073,pi/2]
  const sitting=[...torso,[0.109,-0.009,0.132,0.143,0.412],
    [0.151,0.019,0.114,0.117,0.954],[0.173,0.062,0.094,0.092,1.368],join]
  const upright=[join,[0.167,0.145,0.064,0.059,1.893],[0.137,0.204,0.048,0.044,2.067],
    [0.103,0.268,0.037,0.034,1.933],[0.089,0.328,0.033,0.03,1.568],
    [0.103,0.382,0.032,0.029,1.053],[0.133,0.41,0.033,0.029,0.468],[0.158,0.416,0.029,0.026,0.13]]
  const airborne=[...torso,[0.121,-0.003,0.123,0.135,0.207],[0.191,0.026,0.088,0.095,0.434],
    [0.266,0.054,0.048,0.049,0.287],[0.326,0.066,0.036,0.035,0.097],
    [0.412,0.067,0.031,0.03,0.006],[0.476,0.071,0.029,0.027,0.115],[0.534,0.084,0.027,0.027,0.143]]
  const color=new Color(),shade=new Color(0xc3bfb2),chest=new Color(0xecebe6)
  function sweep(node,stations,root=false) {
    const sections=stations.length-1, n=sections*(far?2:5),m=far?10:32
    sheet(node,n,m,(u,v,put)=>{
      const t=sections*u,i=Math.min(Math.floor(t),sections-1)
      const sample=j=>cubic(t-i,stations[Math.max(i-1,0)][j],stations[i][j],stations[i+1][j],stations[Math.min(i+2,sections)][j])
      const a=pi*2*v,r=sample(2)*Math.cos(a),angle=sample(4)
      const x=sample(0)-Math.sin(angle)*r,y=sample(1)+Math.cos(angle)*r,z=Math.sin(a)*sample(3)
      const grain=far?1:0.956+0.042*Math.sin(1368*x+773*y)*Math.sin(1172*v+33*y)
      color.copy(shade).lerp(chest,MathUtils.smoothstep(y+0.12*x,-0.173,0.024))
      put(L*x-(root?neckRoot.x:0),L*y-(root?neckRoot.y:0),L*z,color,grain)
    },true)
    const {normal}=node.children.at(-1).geometry.attributes
    for(let i=0;i<=n;i++) {
      const first=i*(m+1),last=first+m
      const average=V(0,0).fromBufferAttribute(normal,first).add(V(0,0).fromBufferAttribute(normal,last)).normalize()
      normal.setXYZ(first,...average)
      normal.setXYZ(last,...average)
    }
    return normal
  }
  const base=sweep(body,sitting),top=sweep(neck,upright,true)
  const columns=far?11:33
  for(let i=0;i<columns;i++){
    const j=base.count-columns+i
    const n=V(0,0).fromBufferAttribute(base,j).add(V(0,0).fromBufferAttribute(top,i)).normalize()
    base.setXYZ(j,...n)
    top.setXYZ(i,...n)
  }
  // An extended swimmer in flight has an uninterrupted ventral outline.
  sweep(air,airborne)
}

// From the shoulder to the folded tips, the wing wraps through the
// dorsal ridge and drops into the flank instead of ending in a flat panel.
export function swanFold(length,side) {
  function value(values,u){
    const t=u*(values.length-1), i=Math.min(values.length-2,Math.floor(t))
    return cubic(t-i,values[Math.max(i-1,0)],values[i],values[i+1],values[Math.min(values.length-1,i+2)])
  }
  const ridge=[0.082,0.133,0.168,0.187,0.191,0.177,0.148,0.112,0.073,0.039,0.014]
  const edge=[0.073,0.021,-0.01,-0.026,-0.033,-0.034,-0.027,-0.013,0.001,0.011,0.014]
  const spread=[0.082,0.142,0.158,0.164,0.166,0.158,0.143,0.117,0.082,0.049,0.012]
  return (u,v,depth=0)=>{
    const r=value(ridge,u), low=value(edge,u), wide=value(spread,u)
    const arch=Math.sin(pi*u)**0.78,angle=v*2.52
    const x=0.142-0.459*u+0.045*(0.6-v)*arch
    const y=low+(r-low)*(0.461+0.512*Math.cos(angle))+0.016*arch*Math.sin(2.1*angle)
    const z=wide*Math.sin(angle*0.924)
  const d=0.138*depth
    return [length*x,length*(y+d*Math.cos(angle)),side*length*(z+d*Math.sin(angle))]
  }
}

export function swanHead({head,h,far,oval,loft}) {
  const mask=(x,y,z)=>{
    const line=0.07+0.103*(x-0.31)
    const w=0.102+0.42*Math.max(0,x-0.27)
    return x>0.176&&Math.abs(y-line)<w?black:ivory
  }
  const cranium=oval(head,[0,0,0],[1.29*h,h,0.832*h],mask,0,far?1:2)
  const p=cranium.geometry.attributes.position
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
    p.setXYZ(i,x-0.156*y-0.143*Math.max(-y,0),y*0.912-0.162*x+0.075,z*(0.952-0.152*x))
  }
  cranium.geometry.computeVertexNormals()
  const at=(x,y,r,w)=>[x*h,y*h,0,r*h,w*h]
  const mandible=[
    at(0.65,-0.055,0.476,0.569),at(0.97,-0.061,0.42,0.537),
    at(1.31,-0.12,0.318,0.472),at(1.534,-0.183,0.278,0.456),
    at(1.96,-0.274,0.22,0.448),at(2.42,-0.381,0.171,0.452),
    at(2.602,-0.407,0.126,0.349),at(2.701,-0.435,0.061,0.154),
    at(2.712,-0.452,0.006,0.004)
  ]
  loft(head,mandible,(u,v)=>u<0.24||u>0.836||v< -0.61?black:v<0.28?0xbd4318:orange,far?6:16)
  oval(head,[1.077*h,0.294*h,0],[0.378*h,0.359*h,0.414*h],black,-0.39,far?0:1)
  for(const s of [-1,1]) {
    const eye=(x,y,z,rx,ry,rz,c,tilt=0)=>oval(head,[x*h,y*h,s*z*h],[rx*h,ry*h,rz*h],c,tilt)
    eye(0.395,0.075,0.666,0.235,0.18,0.087,black,-0.15)
    if(far) continue
    eye(0.356,0.076,0.746,0.124,0.115,0.052,0x56372a)
    eye(0.367,0.079,0.77,0.087,0.084,0.045,0x12141c)
    eye(0.395,0.112,0.813,0.026,0.023,0.013,0xfffcf8)
    eye(1.664,-0.091,0.419,0.151,0.056,0.022,0x582e22,-0.32)
    loft(head,[[0.952*h,-0.199*h,0.516*h*s,0.035*h],[1.439*h,-0.252*h,0.466*h*s,0.024*h],
      [2.023*h,-0.357*h,0.433*h*s,0.017*h],[2.573*h,-0.44*h,0.365*h*s,0.012*h]],black,5)
  }
}
