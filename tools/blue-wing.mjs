import * as T from 'three'

// Polyommatus icarus. Draw the fringe, arcs and individual rings in the
// physical plane of the wing. A rectangular UV grid would stretch the
// small dots into bars along the narrow curved tips.
const contours = [
  [[0.046,0.012],[-0.012,0.314],[-0.124,0.641],[-0.346,0.717],
    [-0.554,0.801],[-0.819,0.626],[-0.851,0.396],
    [-0.889,0.187],[-0.759,0.036],[-0.568,0.011],
    [-0.334,-0.016],[-0.039,-0.014],[0.046,0.012]],
  [[0.036,0.006],[0.119,0.274],[0.221,0.705],[0.154,0.926],
    [0.132,1.005],[-0.147,0.901],[-0.288,0.794],
    [-0.464,0.655],[-0.539,0.418],[-0.437,0.293],
    [-0.344,0.173],[-0.061,-0.02],[0.036,0.006]],
]
const eyes = [
  [[-0.155,0.39],[-0.267,0.465],[-0.304,0.552],[-0.413,0.528],[-0.511,0.481],
    [-0.569,0.395],[-0.59,0.282],[-0.63,0.197],[-0.452,0.197],[-0.307,0.152],
    [-0.202,0.28],[-0.375,0.356,1.31,0.65],[-0.476,0.301,0.69,0.59]],
  [[0.111,0.734],[0.05,0.709],[-0.026,0.688],[-0.113,0.65],[-0.184,0.591],[-0.219,0.512],
    [-0.239,0.425],[-0.298,0.366],[0.012,0.488,1.77,0.69],[-0.056,0.226,0.81,0.9],
    [-0.127,0.321,0.66,0.65]],
]
const point=(p,t)=>{
  const i=Math.min(3,Math.floor(t)), u=t-i, v=1-u, a=i*3
  return [0,1].map(j=>v**3*p[a][j]+3*u*v*v*p[a+1][j]+3*u*u*v*p[a+2][j]+u**3*p[a+3][j])
}
const ivory=new T.Color(0xf6f1e7), umber=new T.Color(0x1d1b25), cobalt=new T.Color(0x464ea8)
const lilac=new T.Color(0x788be4), pale=new T.Color(0xb9b0a7), smoke=new T.Color(0x9a958e)
const rust=new T.Color(0xef892b), apricot=new T.Color(0xd19a6c)
const teal=new T.Color(0x76b8ce), base=new T.Color(0x5d9cba)
const smooth=T.MathUtils.smoothstep
export function blueWing(fore, scale, material, ventral) {
  const seg=contours[+fore], [cx,cz]=fore?[-0.106,0.49]:[-0.439,0.34]
  const n=96,m=240, tone=new T.Color(), pos=[],rgb=[],faces=[], margin=[]
  // Distance along the outer arc, measured before folding the two wings.
  let previous=point(seg,1), length=0, next=fore?0.068:0.076
  for (let i=1;i<=240;i++) {
    const t=1+(fore?1.26:1.88)*i/240
    const here=point(seg,t)
    const dx=here[0]-previous[0], dz=here[1]-previous[1], ds=Math.hypot(dx,dz)
    length+=ds
    if(length>=next) {
      margin.push([here[0],here[1],dx/ds,dz/ds])
      next+=fore?0.087:0.107
    }
    previous=here
  }
  function shade(x,z,d) {
    const r=Math.hypot(x,z)
    const spoke=Math.atan2(-x,z)
    const band=Math.abs(Math.sin(spoke*(fore?20:22)+0.56*r+Math.sin(7*spoke)*0.45))
    if (d<0.022) return tone.copy(ivory)
    if (!ventral) {
      if(d<0.039) return tone.copy(umber)
      tone.copy(lilac).lerp(cobalt,smooth(r,0.29,1.15))
      tone.lerp(base,1-smooth(r,0.02,0.35))
      return tone.multiplyScalar((1-0.19*Math.exp(-32*band*band))*(0.62+0.38*smooth(d,0.038,0.095)))
    }
    if (d<0.029) return tone.copy(smoke)
    for (const [u,v,a=1,b=1] of eyes[+fore]) {
      const dx=x-u,dz=z-v
      const ring=((dx+0.27*dz)/a)**2+((dz-0.27*dx)/b)**2
      if (ring<0.031**2) return tone.copy(ring<0.018**2?umber:ivory)
    }
    for (const [u,v,nx,nz] of margin) {
      const along=(x-u)*nx+(z-v)*nz, inside=(z-v)*nx-(x-u)*nz
      if(Math.abs(along)>0.052||inside<0.031||inside>0.162) continue
      const a=along/(fore?0.026:0.035)
      if ((along/0.019)**2+((inside-0.053)/0.014)**2<1) return tone.copy(umber)
      const edge=inside+0.025*a*a
      const depth=fore?0.097:0.115
      if(Math.abs(a)<1.02 && edge>depth && edge<depth+0.011) return tone.copy(umber)
      if(Math.abs(a)<1 && edge>0.069+0.03*a*a && edge<depth) return tone.copy(fore?apricot:rust)
      if(Math.abs(a)<1.08 && edge>0.056 && edge<depth+0.023) return tone.copy(ivory)
    }
    tone.copy(pale).lerp(smoke,0.28*band+0.08*Math.sin(32*r))
    tone.b*=1.24
    tone.lerp(teal,1-smooth(r,0.105,fore?0.39:0.52))
    return tone.multiplyScalar(1+0.17*Math.exp(-24*band*band))
  }
  for (let j=0;j<=m;j++) {
    const [ex,ez]=point(seg,4*j/m)
    const extent=Math.hypot(ex-cx,ez-cz)
    for (let i=0;i<=n;i++) {
      const u=i/n, x=cx+(ex-cx)*u, z=cz+(ez-cz)*u
      const height=(fore?0.03:-0.026)*z+0.019*(1-u*u)
      pos.push(x*scale,height*scale,z*scale)
      shade(x,z,(1-u)*extent).multiplyScalar(0.94+0.06*Math.sin(i*53+j*971))
      rgb.push(...tone)
      const a=j*(n+1)+i,b=a+n+1
      if (j<m&&i<n) {
        if (ventral) faces.push(a,a+1,b,b,a+1,b+1)
        else faces.push(a,b,a+1,b,b+1,a+1)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setIndex(faces)
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3))
  geo.computeVertexNormals()
  const mesh=new T.Mesh(geo,material)
  mesh.name=ventral?'blue-underside':'blue-upper'
  return mesh
}
