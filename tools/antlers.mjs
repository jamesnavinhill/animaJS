import {sweep,oval,grid,profile,pi,tau,ease,rgb} from './sculpt.mjs'

const {sin,cos,abs,min,max}=Math

// Bone 12 is rigidly attached to the poll. The keratin and antler surfaces
// never receive the optional coat pass. Coordinates use an outwards Z axis
// on each side so the left and right branches can differ independently.
export function crown(root,s) {
  const {type:t,face,skull:k,far}=s
  if(!['stag','sika','roe','fallow','ibex','chamois','ram','caribou','elk','bison'].includes(t))return
  const horn=['ibex','chamois','ram','bison'].includes(t)
  for(const sign of [-1,1]) {
    const base=face(t==='bison'?-6:12,t==='bison'?12:t==='roe'?14:t==='stag'?18:15,
      t==='bison'?sign*13:sign*(t==='stag'?12.6:t==='roe'?9.4:t==='elk'?14:10.4))
    const p=(x,y,z)=>[base[0]+x+sign*y*.036,base[1]+y*(1+sign*.012),base[2]+sign*z*(t==='stag'?1.34:t==='roe'?1.31:1)]
    const rootColor=rgb(horn?0x43332a:0x4b2f20)
    const amber=rgb(t==='ram'?0xb69b72:t==='chamois'?0x584436:t==='bison'?0xe6d4b8:horn?0xa38a68:0x987653)
    const end=rgb(horn?t==='bison'||t==='chamois'?0x211c19:0x534536:0xf6e2bb)
    function tine(path,n=9,w=7,tip=true,main=false) {
      const nodes=path.map(([x,y,z,r,b])=>[...p(x,y,z),r,...(b?[b]:[])])
      const rows=far?max(3,Math.floor(path.length*.86)):n
      const {mesh}=sweep(root,nodes,rows,far?4:w,(u,v)=>{
        const grain=.09*sin(tau*v*4+.77*sin(19*u))+.04*cos(v*tau*7+u*5)
        const tint=rootColor.clone().lerp(amber,.39+.26*u+.19*cos(v*tau)+grain)
        if(tip)tint.lerp(end,ease(horn?.687:main?.862:.598,1,u)*.951)
        if(horn&&main&&t!=='bison') {
          const rings=t==='ibex'?18:t==='ram'?24:10
          tint.multiplyScalar(.94+.177*sin(rings*tau*u+sin(v*tau)*.42))
        }
        return tint
      })
      mesh.userData.bone=12
      if(!far&&main) {
        const pos=mesh.geometry.attributes.position
        const norm=mesh.geometry.attributes.normal
        for(let i=0;i<pos.count;i++) {
          const u=Math.floor(i/w)/rows,v=(i%w)*tau/w
          const grooves=sin((t==='ram'?21:t==='ibex'?15:t==='chamois'?9:7)*u*tau+.58*sin(v))
          const ridge=horn?(t==='bison'?0:(t==='ibex'?1.49:t==='ram'?1.12:.31)*grooves):
            .313*(sin(v*4+u*13.4)+.48*cos(v*3+u*39.54))
          const d=ridge*(1-u*u)
          pos.setXYZ(i,pos.getX(i)+norm.getX(i)*d,pos.getY(i)+norm.getY(i)*d,pos.getZ(i)+norm.getZ(i)*d)
        }
        mesh.geometry.computeVertexNormals()
      }
    }
    const burr=t==='roe'?7.2:t==='sika'?7.65:t==='fallow'?9.41:11
    if(!horn) {
      const at=p(0,5,0)
      if(!far){
        // A scalloped burr encircles the beam. Irregular longitudinal
        // folds die into the short, fur-covered pedicle below it.
        const pale=s.palette[1].clone().lerp(rootColor,.446)
        const height=t==='stag'?8:5.7
        const base=grid(root,9,23,(u,v,put)=>{
          const a=tau*v
          const d=(.51+.34*sin(a*8+9*u)+.151*sin(17*a+2.9*u))
          const ridge=Math.exp(-(((u-.68)/.154)**2))
          const r=burr*(.803+.37*(1-u)**1.4+ridge*(.155+.183*d))
          const c=pale.clone().lerp(rootColor,ease(.28,.65,u)).lerp(amber,.538*ridge*d)
          put(...p(cos(a)*r,-height+u*(height+10)+1.2*sin(3*a),sin(a)*r/(t==='stag'||t==='roe'?1.32:1)),c,.781+.341*d)
        }).mesh
        base.userData.bone=12
      }else oval(root,at,[burr*k,4.7,burr*k],0x72563c,4,[0,0,.218]).userData.bone=12
    }
    if(t==='stag') {
      tine([[0,-13,-3,8.9],[0,9,1,8.29],[-8,25,11,7.36],[-39,49,26,6.52],[-68,68,35,6.1],
        [-96,100,47,5.27],[-129,129,53,4.59],[-139,151,54,3.29],[-135,174+sign*5,47,.27]],33,10,true,true)
      tine([[-3,13,5,5.95],[20,12,16,5.36],[42,16,23,4.6],[59,32,31,2.9],[69,55,34,.18]],17,8)
      tine([[-18,34,17,5.31],[-1,39,26,4.25],[9,57,33,2.73],[13,75,35,.23]],13,7)
      tine([[-64,66,34,5.67],[-46,79,44,4.51],[-31,103,49,3.12],[-19+sign*3,128,50,.23]],14,8)
      tine([[-97,101,47,5.31],[-88,125,55,4.1],[-74,142,58,2.93],[-61,167+sign*7,53,.28]],13,8)
      tine([[-123,124,52,4.21],[-116,143,69,3.74],[-108+sign*4,170,75,.22]],11,7)
      if(sign===1)tine([[-132,136,54,3.6],[-151,141,52,2.71],[-163,158,48,.24]],9,6)
    } else if(t==='roe') {
      tine([[0,-7,0,6.2],[0,9,3,5.68],[-3,24,7,4.88],[-3,43,11,4.25],[-7,63,12,3.4],
        [-6+sign,80,10,.21]],24,9,true,true)
      tine([[-3,30,9,4.16],[7,38,12,3.31],[14,55+sign*3,14,.22]],9,7)
      tine([[-4,53,11,3.96],[-17,59,15,2.87],[-23,71,16,.22]],11,7)
    } else if(t==='sika') {
      tine([[0,-5,0,7.8],[-1,11,2,6.48],[-18,29,12,5.71],[-41,55,22,4.5],[-63,89,29,3.34],[-67,114,31,.2]],24,9,true,true)
      tine([[-3,12,4,4.4],[14,22,14,3.82],[26,47,14,.26]],11,7)
      tine([[-31,43,18,4.51],[-22,62,24,3.46],[-12,77,25,.31]],10,7)
      tine([[-56,76,27,3.4],[-69,82,25,2.87],[-84,102,24,.24]],9,7)
    } else if(t==='fallow'||t==='elk') {
      const elk=t==='elk'
      if(elk) {
        tine([[0,-9,0,12],[-3,8,7,9.23],[-11,14,37,8.48],[-14,20,62,7.62]],17,10,false,true)
        tine([[-12,13,44,8],[6,14,55,6.3],[27,24,69,4.91],[34,42,71,.34]],11,8)
      } else {
        tine([[0,-9,0,9],[0,11,2,6.96],[-17,31,14,5.96],[-44,61,24,6.27],[-63,85,32,7.23]],20,9,false,true)
        tine([[-1,13,3,4.72],[16,18,9,4.4],[30,35,15,.35]],12,7)
        tine([[-26,41,17,4.48],[-8,55,21,3.47],[4,75,24,.19]],11,7)
      }
      const blade=elk?[[-13,14,43,6,5],[-18,24,59,27,5.4],[-29,45,79,48,5.16],[-36,69,91,54,4.35],[-43,91,96,39,3.5],[-43,104,97,.7,.2]]:
        [[-38,53,21,4,4],[-54,71,28,15,5],[-67,91,33,26,4.75],[-81,113,36,32,4.5],[-93,132,34,23,3.2],[-103,143,29,.46,.21]]
      const palm=grid(root,far?6:23,far?6:16,(u,v,put)=>{
        const [x,y,z,w,d]=profile(blade,u),a=tau*v
        put(...p(x+w*cos(a),y+(elk?-1:7)*cos(a),z+d*sin(a)),amber,(.81+.16*sin(a)+.11*sin(tau*v*5+u*.44))*(.81+.45*u))
      },sign>0)
      palm.mesh.userData.bone=12
      for(let i=0;i<(elk?6:5);i++){
        const f=i/(elk?5:4)
        const [x,y,z,w]=profile(blade,.33+.511*f)
        const baseX=x-w*.819
        tine([[baseX,y-5,z,4.48],[baseX-10,y+3,z+3,3.49],
          [baseX-16-5*sin(f*4),y+9+f*10,z+5.88,.21]],8,6)
      }
      if(elk)for(let i=0;i<4;i++) {
        const x=-74+23*i
        tine([[x,79,92,6.64],[x+2,98,97,5.52],[x+4,112+8*sin(i*3+sign),94,.2]],9,7)
      }
    } else if(t==='caribou') {
      tine([[0,-9,-2,9],[0,14,3,6.5],[-23,31,15,5.5],[-74,53,42,4.77],[-111,77,52,4.8],
        [-124,114,51,4.37],[-113,145,42,4.42],[-92,164,34,4],[-66,175,25,.25]],34,9,true,true)
      tine([[0,17,3,4.68],[24,18,8,4.21],[53,15,9,4.64],[68,19,12,.37]],16,7)
      tine([[40,17,8,4.21],[50,29,9,3.84],[63,36,15,.38]],9,6)
      tine([[-33,34,23,4],[-19,53,28,3.36],[0,66,32,.31]],12,7)
      for(let i=0;i<3;i++) {
        const x=-115+i*13
        tine([[x,143+i*8,43-i*5,4.6],[x,165+i*7,46-i*4,3.72],[x+9,186+i*4,44-i*4,.31]],9,6)
      }
    } else if(t==='ibex') {
      tine([[0,-8,0,13],[-4,21,4,14],[-29,58,15,13],[-62,85,20,11],[-109,104,24,8.61],
        [-156,103,21,5.77],[-192,91,16,3.6],[-207,82,11,.67]],51,13,true,true)
    } else if(t==='ram') {
      const curl=[[1,-7,-5,9],[0,2,-1,17.4]]
      for(let i=0;i<=18;i++){
        const u=i/18,a=1.29+u*4.923
        const r=48-u*18
        curl.push([-19+cos(a)*r,-38+sin(a)*r,5+u*58,17.3*(1-u)**.69+.66])
      }
      tine(curl,56,13,true,true)
    } else if(t==='chamois') {
      tine([[0,-8,0,6],[1,17,2,5.48],[0,42,5,4.32],[-3,66,6,3.43],[-12,76,8,2.69],
        [-22,73,9,1.98],[-26,61,10,.46]],25,9,true,true)
    } else {
      tine([[0,-6,-6,9.7],[2,2,10,10.6],[-4,9,24,8.86],[-8,19,33,6.64],[-8,31,34,4.8],[-1,42,29,2.8],[5,47,20,.38]],20,10,true,true)
    }
  }
}
