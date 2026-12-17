import * as T from 'three'
import {faceSurface,socket} from './sockets.mjs'
import { makeField, weightedGeometry } from './skin-field.mjs'
import { grid, oval, sweep, ease, profile, rgb, tau } from './sculpt.mjs'

const { sin, cos, abs, min, max, exp, PI } = Math
const C = hex => new T.Color(hex)
const m = values => values.map(value => value * 0.001)
const lerp = (a, b, t) => a + (b - a) * t
const sq = x => x * x

// Authored in millimetres. Forward is +X, dorsal is +Y, and the animal's
// left-right axis is Z. Dimensions keep the common small-mammal scale true.
const designs = {
  'eurasian-beaver': {
    type: 'beaver', scale: 1, foot: -0.238, spanX: [-649, 652], fit: 1.10,
    nose: [643, 22, 0], jaw: [577, -5, 0], eye: [530, 65, 91, 8.4],
    ear: [468, 102, 79, 18, 14], head: [505, 45, 0], hips: [-241, -2, 0],
    chest: [182, 0, 0], neck: [342, 25, 0], tail: [-332, -36, 0], tailLength: 292,
    radii: { body: [197, 138, 162], rump: [166, 120, 144], chest: [143, 125, 139],
      skull: [102, 82, 91], muzzle: [67, 39, 57], leg: 29, foot: [58, 18, 48],
      tailY: 14, tailZ: [42, 87, 113, 104, 79, 51, 26, 10] },
    coat: [0x40291e, 0x68412a, 0x98633e, 0x35261f, 0x75513b],
    bellyY: -62, whiskers: 87, noseColour: 0x211d1a, pawColour: 0x33231d,
    ears: 'small', web: true, incisors: true, tailStyle: 'paddle',
    tailColor: [0x382a22, 0x554032],
    legs: [
      [[145, -8, -99], [160, -79, -110], [184, -178, -112], [201, -219, -111], [244, -215, -111]],
      [[145, -8, 99], [160, -79, 110], [184, -178, 112], [201, -219, 111], [244, -215, 111]],
      [[-228, -5, -103], [-192, -86, -117], [-315, -176, -125], [-289, -223, -124], [-239, -222, -124]],
      [[-228, -5, 103], [-192, -86, 117], [-315, -176, 125], [-289, -223, 124], [-239, -222, 124]],
    ],
  },
  coypu: {
    type: 'coypu', scale: 1, foot: -0.151, spanX: [-554, 437], fit: 0.84,
    nose: [427, 22, 0], jaw: [371, -6, 0], eye: [333, 52, 48, 7.5],
    ear: [302, 81, 41, 22, 19], head: [318, 37, 0], hips: [-189, 0, 0],
    chest: [112, 0, 0], neck: [232, 15, 0], tail: [-245, -27, 0], tailLength: 299,
    radii: { body: [148, 88, 104], rump: [112, 79, 91], chest: [96, 82, 87],
      skull: [64, 56, 49], muzzle: [65, 32, 38], leg: 18, foot: [35, 10, 25],
      tailY: 9, tailZ: [12, 11, 10, 9, 8, 7, 6, 5] },
    coat: [0x51331f, 0x7d4d2c, 0xb27745, 0x332720, 0x8d6850],
    bellyY: -40, whiskers: 72, noseColour: 0x362620, pawColour: 0x49352c,
    ears: 'round', web: true, incisors: true, tailStyle: 'rat',
    legs: [
      [[87, -4, -57], [74, -49, -64], [106, -113, -68], [128, -140, -67], [161, -137, -67]],
      [[87, -4, 57], [74, -49, 64], [106, -113, 68], [128, -140, 67], [161, -137, 67]],
      [[-180, -2, -60], [-143, -52, -70], [-203, -113, -74], [-178, -145, -73], [-139, -143, -73]],
      [[-180, -2, 60], [-143, -52, 70], [-203, -113, 74], [-178, -145, 73], [-139, -143, 73]],
    ],
  },
  muskrat: {
    type: 'muskrat', scale: 1, foot: -0.126, spanX: [-425, 292], fit: 0.62,
    nose: [285, 19, 0], jaw: [242, -5, 0], eye: [218, 45, 39, 6.5],
    ear: [190, 69, 33, 15, 12], head: [210, 32, 0], hips: [-151, 0, 0],
    chest: [68, 0, 0], neck: [142, 12, 0], tail: [-180, -19, 0], tailLength: 239,
    radii: { body: [128, 77, 82], rump: [103, 70, 75], chest: [88, 70, 75],
      skull: [54, 46, 39], muzzle: [46, 25, 29], leg: 15, foot: [28, 8, 20],
      tailY: 9, tailZ: [13, 14, 15, 15, 14, 12, 9, 6] },
    coat: [0x38271e, 0x67412a, 0x9b6240, 0x2d2723, 0x7e5a43],
    bellyY: -34, whiskers: 49, noseColour: 0x29211d, pawColour: 0x382923,
    ears: 'tiny', web: false, incisors: false, tailStyle: 'rudder',
    legs: [
      [[54, -3, -45], [45, -41, -52], [73, -93, -54], [91, -116, -53], [120, -113, -53]],
      [[54, -3, 45], [45, -41, 52], [73, -93, 54], [91, -116, 53], [120, -113, 53]],
      [[-145, -2, -47], [-116, -45, -53], [-171, -93, -56], [-151, -120, -55], [-117, -118, -55]],
      [[-145, -2, 47], [-116, -45, 53], [-171, -93, 56], [-151, -120, 55], [-117, -118, 55]],
    ],
  },
  'water-vole': {
    type: 'water-vole', scale: 1, foot: -0.099, spanX: [-252, 205], fit: 0.40,
    nose: [200, 15, 0], jaw: [170, -5, 0], eye: [144, 35, 31, 5.2],
    ear: [127, 54, 27, 13, 10], head: [141, 27, 0], hips: [-106, 0, 0],
    chest: [39, 0, 0], neck: [95, 10, 0], tail: [-133, -14, 0], tailLength: 113,
    radii: { body: [84, 61, 71], rump: [73, 56, 65], chest: [61, 55, 60],
      skull: [43, 36, 31], muzzle: [37, 21, 22], leg: 11, foot: [21, 6, 15],
      tailY: 9, tailZ: [15, 15, 14, 13, 12, 11, 9, 7] },
    coat: [0x4d3023, 0x855338, 0xb9784b, 0x3c2b25, 0x936748],
    bellyY: -27, whiskers: 38, noseColour: 0x342520, pawColour: 0x50342b,
    ears: 'hidden', web: false, incisors: false, tailStyle: 'vole',
    legs: [
      [[35, -1, -34], [29, -33, -39], [52, -70, -41], [67, -90, -40], [92, -88, -40]],
      [[35, -1, 34], [29, -33, 39], [52, -70, 41], [67, -90, 40], [92, -88, 40]],
      [[-101, -1, -35], [-79, -34, -39], [-119, -71, -42], [-101, -94, -41], [-75, -92, -41]],
      [[-101, -1, 35], [-79, -34, 39], [-119, -71, 42], [-101, -94, 41], [-75, -92, 41]],
    ],
  },
  'alpine-marmot': {
    type: 'marmot', scale: 1, foot: -0.173, spanX: [-341, 293], fit: 0.57,
    nose: [287, 28, 0], jaw: [244, -3, 0], eye: [215, 54, 52, 7.0],
    ear: [190, 83, 43, 15, 13], head: [211, 45, 0], hips: [-159, -1, 0],
    chest: [81, 0, 0], neck: [157, 17, 0], tail: [-194, -29, 0], tailLength: 135,
    radii: { body: [143, 103, 114], rump: [118, 91, 103], chest: [116, 98, 109],
      skull: [65, 54, 52], muzzle: [49, 30, 34], leg: 22, foot: [40, 13, 29],
      tailY: 27, tailZ: [28, 31, 32, 29, 25, 20, 15, 9] },
    coat: [0x5d4939, 0x927453, 0xcab18f, 0x332722, 0xb68c5c],
    bellyY: -48, whiskers: 55, noseColour: 0x302620, pawColour: 0x433128,
    ears: 'round', web: false, incisors: false, tailStyle: 'bushy',
    legs: [
      [[77, -1, -67], [64, -57, -73], [91, -131, -76], [111, -160, -75], [150, -157, -75]],
      [[77, -1, 67], [64, -57, 73], [91, -131, 76], [111, -160, 75], [150, -157, 75]],
      [[-152, -4, -68], [-122, -62, -77], [-206, -135, -80], [-178, -168, -79], [-139, -165, -79]],
      [[-152, -4, 68], [-122, -62, 77], [-206, -135, 80], [-178, -168, 79], [-139, -165, 79]],
    ],
  },
  'european-hamster': {
    type: 'hamster', scale: 1, foot: -0.108, spanX: [-194, 187], fit: 0.34,
    nose: [184, 12, 0], jaw: [154, -7, 0], eye: [124, 31, 36, 5.1],
    ear: [114, 55, 30, 16, 13], head: [121, 24, 0], hips: [-90, 0, 0],
    chest: [43, 0, 0], neck: [84, 7, 0], tail: [-120, -15, 0], tailLength: 61,
    radii: { body: [74, 62, 68], rump: [70, 57, 64], chest: [62, 54, 60],
      skull: [40, 34, 31], muzzle: [34, 20, 22], leg: 11, foot: [21, 6, 15],
      tailY: 8, tailZ: [9, 8, 7, 6, 5, 4, 3, 2] },
    coat: [0x984d2a, 0x77391f, 0x171719, 0x141517, 0xb8753b],
    bellyY: -18, whiskers: 34, noseColour: 0x382520, pawColour: 0x49322b,
    ears: 'round', web: false, incisors: false, tailStyle: 'stub', hamster: true,
    legs: [
      [[36, -1, -39], [30, -36, -43], [51, -79, -45], [64, -100, -44], [92, -98, -44]],
      [[36, -1, 39], [30, -36, 43], [51, -79, 45], [64, -100, 44], [92, -98, 44]],
      [[-86, -2, -40], [-68, -38, -45], [-111, -80, -47], [-94, -104, -46], [-65, -102, -46]],
      [[-86, -2, 40], [-68, -38, 45], [-111, -80, 47], [-94, -104, 46], [-65, -102, 46]],
    ],
  },
  'european-ground-squirrel': {
    type: 'ground-squirrel', scale: 1, foot: -0.099, spanX: [-238, 179], fit: 0.39,
    nose: [176, 10, 0], jaw: [145, -5, 0], eye: [117, 34, 31, 5.8],
    ear: [107, 54, 26, 15, 12], head: [112, 27, 0], hips: [-87, 0, 0],
    chest: [38, 0, 0], neck: [76, 8, 0], tail: [-113, 11, 0], tailLength: 125,
    radii: { body: [77, 58, 61], rump: [64, 51, 54], chest: [59, 49, 52],
      skull: [40, 34, 29], muzzle: [36, 20, 20], leg: 10, foot: [22, 6, 14],
      tailY: 20, tailZ: [14, 17, 20, 21, 20, 17, 13, 8] },
    coat: [0x604126, 0xa97740, 0xe4c291, 0x342922, 0xb1834e],
    bellyY: -23, whiskers: 35, noseColour: 0x34241d, pawColour: 0x573b2a,
    ears: 'tiny', web: false, incisors: false, tailStyle: 'brush',
    legs: [
      [[32, -1, -34], [26, -33, -38], [49, -74, -40], [62, -92, -39], [90, -90, -39]],
      [[32, -1, 34], [26, -33, 38], [49, -74, 40], [62, -92, 39], [90, -90, 39]],
      [[-83, -1, -35], [-67, -38, -40], [-114, -75, -42], [-95, -97, -41], [-67, -95, -41]],
      [[-83, -1, 35], [-67, -38, 40], [-114, -75, 42], [-95, -97, 41], [-67, -95, 41]],
    ],
  },
}

const keys = Object.keys(designs)

function paintCoat(geometry, key, spec, far) {
  const pos = geometry.attributes.position
  const colours = []
  const [back, side, belly, dark, warm] = spec.coat.map(C)
  const out = C(0), noise = C(0), light = C(0xffefd7)
  const spots = key === 'european-ground-squirrel'
    ? [[-73, 54, 49, 14], [-44, 66, 42, 12], [-11, 63, 48, 13], [22, 54, 42, 12], [50, 38, 33, 10]] : []
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = abs(pos.getZ(i))
    const dorsal = ease(spec.bellyY + 28, spec.bellyY + 117, y) * (1 - ease(0.35, 0.82, z / max(1, spec.radii.body[2])))
    const flank = ease(0.24, 0.9, z / max(1, spec.radii.body[2])) * (1 - 0.36 * dorsal)
    const under = 1 - ease(spec.bellyY - 5, spec.bellyY + 55, y)
    out.copy(back).lerp(side, flank * 0.69).lerp(warm, dorsal * (key === 'eurasian-beaver' ? 0.17 : 0.24))
    out.lerp(belly, under * (key === 'european-hamster' ? 0.82 : 0.78))
    const crown = ease(0.44, 0.84, y / max(1, spec.radii.body[1]))
    out.lerp(dark, crown * (key === 'muskrat' || key === 'water-vole' || key === 'european-hamster' ? 0.26 : 0.13))

    const face = ease(spec.head[0] - spec.radii.skull[0] * 0.30,
      spec.head[0] + spec.radii.skull[0] * 0.88, x)
    if (key === 'eurasian-beaver') out.lerp(warm, face * 0.12)
    if (key === 'coypu') {
      const muzzle = face * ease(8, 36, y) * (1 - ease(26, 58, y)) * ease(0.45, 0.92, z / 45)
      out.lerp(light, muzzle * 0.74)
    }
    if (key === 'alpine-marmot') {
      const shoulder = ease(-30, 60, x) * ease(-14, 62, y)
      out.lerp(dark, shoulder * 0.22)
      const mantle = ease(155, 210, x) * (1 - ease(28, 70, y))
      out.lerp(C(0x413027), mantle * 0.62)
      const bib = exp(-sq((x - 154) / 57) - sq((y + 22) / 31) - sq((z - 76) / 37))
      out.lerp(C(0xd5bd99), bib * 0.58)
    }
    if (key === 'european-hamster') {
      const flankDark = 1 - ease(0.70, 1.22,
        sq((x + 31) / 42) + sq((y - 13) / 38) + sq((z - 50) / 25))
      // The pale flank marking narrows over the hip and breaks up in
      // the guard hairs instead of forming a perfect disc.
      const fleck=sin(.362*x-.146*y+sin(.12*z))+.738*cos(.374*y+.321*x)
      const flankWhite=1-ease(.358,1.336,
        sq((x+87+.246*y+1.311*fleck)/31)+sq((y-14-4.64*sin(.094*x)+2.642*fleck)/18)
        +sq((z-48)/25)+.108*fleck)
      const cheek = exp(-sq((x - 102) / 26) - sq((y - 2) / 23) - sq((z - 20) / 20))
      out.lerp(dark, flankDark * .691)
      out.lerp(light, flankWhite * .731)
      out.lerp(light, cheek * 0.85)
      const stripe=ease(4,-17,y+5*sin(x*.047))*ease(116,76,x)
      out.lerp(dark,.943*stripe*ease(spec.foot*1000,-27,y))
      out.lerp(light,ease(1.42,.576,Math.hypot((x-78)/23,(y-6)/17))*ease(11,37,z))
      const bib = exp(-sq((x - 48) / 45) - sq((y + 26) / 28) - sq((z - 53) / 24))
      out.lerp(C(0xe7d8c0), bib * 0.88)
    }
    if (key === 'european-ground-squirrel') {
      let fleck = 0
      for (const [sx, sy, sz, radius] of spots) {
        const q = exp(-sq((x - sx) / radius) - sq((y - sy) / (radius * 0.62)) - sq((z - sz) / (radius * 0.78)))
        fleck = max(fleck, q)
      }
      out.lerp(C(0xe9d5b0), fleck * 0.88)
    }

    const [ex,ey,ez,er]=spec.eye
    const [nx,ny]=spec.nose
    const socket = Math.hypot((x-ex)/(er*2.83),(y-ey)/(er*2.17),(z-ez)/(er*1.996))
    out.lerp(dark,.897*ease(1.11,.396,socket))
    const cheek=exp(-sq((x-nx+3.1*er)/(er*4.6))-sq((y-ny+2.01*er)/(er*2.91)))
    out.lerp(spec.hamster||spec.coypu?light:belly,cheek*(spec.hamster?.983:spec.coypu?.84:.457))
    const brow=exp(-sq((x-ex+1.6*er)/(er*3.13))-sq((y-ey-2.401*er)/(er*1.1)))
    out.lerp(spec.hamster?light:warm,brow*(spec.hamster?.84:.546))
    const crownLine=ease(ex-6*er,ex+3*er,x)*ease(ey,ey+er*3.993,y)
    out.lerp(back,crownLine*.458)
    if(spec.marmot)out.lerp(dark,ease(ex-3*er,nx,x)*ease(ny-3*er,ny+er*2,y)*.431)
    const pad=ease(spec.foot*1000*.576,spec.foot*1000*.894,y)
    const mask=ease(spec.tail[0]-.041*spec.tailLength,spec.tail[0]-.281*spec.tailLength,x)
    if(spec.tailStyle==='rat'||spec.tailStyle==='rudder'||spec.tailStyle==='vole')
      out.lerp(dark,mask*(.81+.142*sin(3.21*x+y*.91)))
    out.lerp(C(spec.pawColour),pad*.864)
    const grain = far ? 0 : (sin(x * 0.241 + y * 0.87 + z * 0.412) + cos(x * 0.79 - y * 0.339 + z * 0.527)) * 0.054
    noise.copy(out).multiplyScalar(1 + grain + 0.035 * dorsal)
    colours.push(noise.r, noise.g, noise.b)
  }
  geometry.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
}

// Flat-backed swimmers and the much rounder upland rodents share a
// skeleton, but have different shoulders, cheeks, foot pads and tails.
function shapeFor(key){
  const source=designs[key]
  const {type:t,radii:r}=source
  const beaver=t==='beaver',coypu=t==='coypu',marmot=t==='marmot',hamster=t==='hamster'
  const small=hamster||t==='ground-squirrel'||t==='water-vole'
  const foot=({beaver:-.196,coypu:-.126,muskrat:-.106,'water-vole':-.079,
    marmot:-.147,hamster:-.079,'ground-squirrel':-.083})[t]
  const legScale=foot/source.foot
  const legs=source.legs.map((row,i)=>row.map(([x,y,z],j)=>{
    if(!j)return [x,y,z]
    const pad=j===3||j===4
    const level=pad?foot*1000+r.foot[1]*(j===3?1.074:.864):y*legScale
    const pos=pad&&i<2?(x-source.chest[0])*.677+source.chest[0]:x
    return [pos,level,z*(i<2?.984:1)]
  }))
  const skull=({
    beaver:[131,99,108],coypu:[88,69,67],muskrat:[63,52,48],
    'water-vole':[51,43,38],marmot:[79,64,69],hamster:[54,48,44],'ground-squirrel':[50,43,37]
  })[t]
  const eye=({
    beaver:[549,68,96,10.7],coypu:[351,54,59,9.3],muskrat:[236,44,43,7.56],
    'water-vole':[165,35,33,6.21],marmot:[242,56,62,9.58],hamster:[141,35,39,7.96],
    'ground-squirrel':[132,35,33,7.34]
  })[t]
  const ear=({
    beaver:[454,109,79,31,24],coypu:[296,86,44,26,21],muskrat:[198,65,35,17,14],
    'water-vole':[127,54,28,14,12],marmot:[187,80,54,21,17],hamster:[103,62,33,21,16],
    'ground-squirrel':[102,58,27,17,14]
  })[t]
  const snout=beaver?[639,32,0]:[source.nose[0]-2,source.nose[1]+(small?1.7:4),0]
  const radii={...r,skull,
    leg:r.leg*(marmot?1.46:beaver?1.364:1.246),
    body:r.body.map((v,i)=>v*(i===0?1.129:i===1?beaver?1.187:1.064:.934)),
    tailZ:beaver?[41,61,83,91,90,81,68,39]:r.tailZ}
  return {...source,foot,legs,radii,nose:snout,eye,ear,beaver,coypu,marmot,small,hamster,
    tailLength:beaver?352:source.tailLength,tail:beaver?[-326,-56,0]:source.tail}
}

function addFieldGeometry(key, spec, far) {
  const field = makeField(spec.radii.body[1]/68)
  const {ball,link}=field
  const {radii:r,beaver,coypu,marmot,hamster,small,hips,chest,head,tail,tailLength}=spec
  const [hx,hy]=head,[nx,ny]=spec.nose
  const span=chest[0]-hips[0],h=r.body[1],w=r.body[2],taper=beaver?.92:marmot?.95:hamster?.927:.864
  const length=r.skull[0],height=r.skull[1],width=r.skull[2]
  const soft=h*.252
  ball(0,[hips[0]+span*.112,.026*h,0],[r.rump[0]*1.101,h*(marmot?1.031:.964),w],soft,.057)
  ball(1,[lerp(hips[0],chest[0],.49),h*.014,0],[span*.718,h,w],soft,-.116)
  ball(2,[chest[0]-.06*span,.011*h,0],[r.chest[0]*1.296,h*taper,r.chest[2]*1.01],soft,-.185)
  link(1,[hips[0]+span*.163,h*.51,0],[chest[0],.381*h,0],h*.547,h*.479,soft)
  // Run the nape into the base of the ear, keeping the visible throat
  // broad. A beaver's muzzle is almost continuous with its brow.
  link(3,[chest[0],h*.069,0],[hx-length*.36,hy+.038*h,0],h*taper*.936,width*.904,h*.287)
  link(3,[chest[0],h*.482,0],[hx-length*.31,hy+.468*height,0],h*.378,height*.471,.224*h)
  ball(4,[hx-.097*length,hy,0],[length*.886,height*.97,width],.193*height,-.217)
  ball(4,[lerp(hx,nx,.421),lerp(hy,ny,.667)-.238*height,0],[length*.484,height*.518,width*.774],height*.179,-.256)
  ball(4,[lerp(hx,nx,.634),lerp(hy,ny,.62)+height*.145,0],
    [length*.371,height*.338,width*.459],height*.166,-.38)
  ball(4,[nx-.238*length,ny-.138*height,0],
    [length*.27,height*.348,width*(beaver?.638:coypu?.564:.509)],height*.116,-.138)
  for(const sign of [-1,1]){
    ball(4,[hx+.098*length,hy-.262*height,sign*.627*width],
      [length*.556,height*.522,width*(hamster?.534:.353)],.169*width,-.313)
    ball(4,[nx-.243*length,ny-.189*height,sign*.3*width],
      [length*.241,height*.291,width*(coypu?.391:.346)],height*.119,-.142)
  }
  const legRows=spec.legs
  for(let i=0;i<4;i++){
    const [a,b,c,d,e]=legRows[i],id=18+i*4,front=i<2
    const rad=r.leg*(front?1:1.22)
    const z=a[2]*.94
    ball(id,[a[0]-rad*.43,-h*.323,z],
      [rad*(front?1.452:1.751),h*(front?.682:.824),rad*(front?.98:1.219)],h*.264,front?.328:-.32)
    link(id,a,b,rad*1.29,rad*.932,rad*.483)
    link(id+1,b,c,rad*(front?.839:.943),rad*.562,rad*.47)
    link(id+2,c,d,rad*.548,rad*.416,rad*.39)
    link(id+3,d,e,r.foot[1]*.957,r.foot[1]*.581,r.foot[1]*.37)
  }

  const tailPoints=[]
  const long=spec.tailStyle==='brush'||spec.tailStyle==='bushy'
  const tipUp=spec.tailStyle==='brush'
  for(let i=0;i<=8;i++){
    const u=i/8
    const lift=long?(tipUp?42:16)*sin(PI*u)-h*.16*u:
      beaver?-.29*h*u:-h*.427*u
    tailPoints.push([tail[0]-tailLength*u,tail[1]+lift,0])
  }
  if(!beaver)for(let i=0;i<8;i++){
    const a=tailPoints[i],b=tailPoints[i+1],rad=r.tailZ[i]
    link(10+i,a,b,rad*(long?1:.689),i===7?rad*.263:r.tailZ[i+1]*(long?1:.689),min(5,rad*.427))
  }
  const target=far?1096:23900
  const geo=field.mesh((far?.097:.0268)*h,target,g=>paintCoat(g,key,spec,far))
  paintCoat(geo,key,spec,far)
  return {geo,legRows,tailPoints}
}

function boneGroup(root, bone) {
  const group = new T.Group()
  group.userData.bone = bone
  root.add(group)
  return group
}

function addFace(root, key, spec, far, geo) {
  const {nose:[nx,ny],eye:[ex,ey,,er],ear:[ux,uy,uz,eh,ew],beaver,coypu,hamster,marmot}=spec
  const head=boneGroup(root,4),jaw=boneGroup(root,9)
  const [r,h,w]=spec.radii.skull
  const surface=faceSurface(geo,ux-2*ew)
  const leather=hamster?0xac6961:beaver?0x201e20:0x242022
  const snout=beaver?.297:coypu?.288:hamster?.246:.227
  const nose=grid(head,far?4:11,far?7:16,(u,v,put)=>{
    const [x,width]=profile([[-.146,.21],[-.021,.916],[.048,1],[.118,.858],[.16,.486],[.166,.01]],u)
    const a=cos(tau*v),b=sin(tau*v)
    const z=snout*width*b*(1+.317*a)
    put(nx+r*(x+.032*width*a),ny+h*(.013+.17*width*a),z*w,leather,.842+.182*a+.198*u)
  },true).mesh
  nose.userData.bone=4
  for(const s of [-1,1]){
    const i=s>0?1:0
    socket(root,{x:ex,y:ey,r:er,sign:s,id:7+i,far,surface,fur:spec.coat[0],
      iris:beaver||hamster?0x633e25:0x774a29,round:beaver?.724:.839})
    const ear=boneGroup(root,5+i)
    const pink=hamster?0xbd8072:beaver?0x705349:0xa36b51
    const base=surface(ux,uy-.214*eh)||uz*.85
    grid(ear,far?4:11,far?6:15,(u,v,put)=>{
      const a=cos(tau*v),b=sin(tau*v)
      const width=ew*(.226*(1-u)+.919*sin(Math.PI*u)**.589)
      const top=(u-.469)*eh*(beaver?1.52:1.75)
      const cup=.341*b-.332*max(0,b)**2
      const c=rgb(spec.coat[0]).lerp(rgb(spec.coat[3]),ease(.11,.37,b)*.872)
      c.lerp(rgb(pink),ease(.383,.911,b)*ease(.909,.72,u)*.683)
      put(ux+width*(a+.294*cup)-u*ew*.618,uy+top,
        s*(base+width*(cup-.314*a)+eh*.51*(u-.062)),c,.868+.147*u+.076*sin(v*37+u))
    },s>0)
    if(far)continue
    oval(head,[nx+.124*r,ny+.028*h,s*w*snout*.602],[r*.047,h*.052,w*.072],0x100e0e,8,
      [0,-s*.426,s*.186])
    const lip=[]
    for(let i=0;i<8;i++){
      const u=i/7,x=nx-r*(.022+.343*u),y=ny-h*(.224+.128*u+.106*sin(u*3.14))
      lip.push([x,y,s*(surface(x,y)+.0027*w),(.005+.017*sin(u*3.14))*h])
    }
    sweep(jaw,lip,10,5,0x412b20)
    if(spec.incisors){
      const size=beaver?1:.725
      oval(jaw,[nx-.137*r,ny-.278*h,s*5.25*size],[5.4*size,9*size,4.7*size],0x994824,8,[0,0,.12])
    }
    for(let j=0;j<(beaver?13:10);j++){
      const u=j/(beaver?13:10),row=j%3
      const x=nx-r*(.173+.179*row+.158*u),y=ny+h*(.047-.302*u+.081*sin(7*j))
      const z=s*(surface(x,y)-w*.006)
      const length=spec.whiskers*(.64+.456*cos(j*2.34)**2)
      const drift=length*(.773-1.339*u),rise=(.239-.528*u)*length
      const col=j%4===0?0xc0ad8e:beaver?0x604636:0x97795a
      sweep(head,[[x,y,z,.0071*h],[x+.23*drift,y+.491*rise,z+s*length*.358,.0059*h],
        [x+.745*drift,y+.928*rise,z+s*length*.78,.0031*h],[x+drift,y+rise-length*.096,z+s*length,.00072*h]],5,3,col)
    }
  }
  if(!far)oval(jaw,[nx-.326*r,ny-.342*h,0],[r*.278,h*.146,w*.384],
    hamster||coypu?0xeed7b1:spec.coat[2],11,[0,0,-.214])
}

function addPaws(root, key, spec, legs, far) {
  for (let i = 0; i < 4; i++) {
    const row = legs[i], id = 18 + i * 4 + 3, front = i < 2, side = i % 2 ? 1 : -1
    const paw = boneGroup(root, id)
    const [x, y, z] = row[4], [length, height, width] = spec.radii.foot
    const colour = spec.pawColour
    oval(paw, [x-length*.427, y, z], [length*.768, height*.868, width*.678], colour, far ? 5 : 9)
    const toes = key === 'water-vole' || key === 'european-hamster' ? 4 : 5
    if (!far) {
      for (let toe = 0; toe < toes; toe++) {
        const across = (toe - (toes - 1) * 0.5) * width * 0.22
        const toeX = x + length * (0.314 + 0.126 * (1 - abs(toe - (toes - 1) * 0.5)))
        oval(paw, [toeX, y-height*.283, z + across], [length * 0.391, height * 0.548, width * 0.129], colour, 6)
        const claw = key === 'eurasian-beaver' || key === 'alpine-marmot' ? 7 : 4.5
        sweep(paw, [
          [toeX + length * 0.308, y + 1.2, z + across, 1.7],
          [toeX + length * .388 + claw * 0.52, y - 0.4, z + across, 1.1],
          [toeX + length * .426 + claw, y - 1.2, z + across + side * 0.2, 0.08],
        ], 4, 4, key === 'eurasian-beaver' ? 0x806950 : 0x34241f)
      }
      if (spec.web && !front) {
        grid(paw, 3, 16, (u, v, put) => {
          const angle = tau * v
          const fan = cos(angle)
          const transverse = sin(angle)
          const px = x + length * (0.07 + 0.64 * u) + max(0, fan) * length * 0.12
          const pz = z + transverse * width * (0.28 + 0.40 * u)
          const py = y - 2.4 - 5.0 * sin(Math.PI * u) * abs(transverse)
          put(px, py, pz, key === 'eurasian-beaver' ? 0x725542 : 0x8a6149, 0.88)
        }, false)
      }
    }
  }
}

function addTailTexture(root, key, spec, points, far) {
  if(!spec.beaver)return
  // A single flattened paddle. Skin and scale colour follow its eight
  // articulated spans. No loose scale meshes hovering over the surface.
  const [lo,hi]=spec.tailColor.map(C)
  const rows=far?10:48,cols=far?7:22
  const paddle=grid(root,rows,cols,(u,v,put)=>{
    const point=lerp(0,8,u),i=min(7,Math.floor(point)),part=point-i
    const [width,h]=profile([[42,26],[49,22],[68,18],[78,17],[83,16],
      [82,15],[70,13],[52,10],[24,5],[1,1]],u)
    const z=sin(tau*v)*width
    const x=lerp(points[i][0],points[i+1][0],part)
    const y=lerp(points[i][1],points[i+1][1],part)+h*cos(tau*v)
    const ridge=cos(.574*x+.481*z)*cos(.485*x-.563*z)
    const hue=lo.clone().lerp(hi,.342+.321*ridge+.182*sin(47*v+u*5))
    put(x,y+(far?0:ridge*1.275),z,hue,.894+.117*abs(cos(tau*v)))
  },true).mesh
  paddle.userData.bind=(p,i,ids,mass)=>{
    const t=7*Math.floor(i/cols)/rows,j=min(6,Math.floor(t)),w=Math.round(255*(t-j))
    ids.push(10+j,11+j,0,0);mass.push(255-w,w,0,0)
  }
}

export function buildBankMammal(key, far = false) {
  if (!Object.hasOwn(designs, key)) throw new RangeError('Unknown riverbank mammal ' + String(key))
  const spec = shapeFor(key)
  const { geo, legRows, tailPoints } = addFieldGeometry(key, spec, far)
  const root = new T.Group()
  root.add(new T.Mesh(geo, new T.MeshStandardMaterial({
    vertexColors: true, side: T.DoubleSide, roughness: 0.91,
  })))
  addFace(root,key,spec,far,geo)
  addPaws(root, key, spec, legRows, far)
  addTailTexture(root, key, spec, tailPoints, far)

  const scale = 0.001 * spec.scale
  const rows = legRows.map(row => row.map(p => m(p)))
  const anchors = {
    skin: 34,
    scale: (spec.spanX[1] - spec.spanX[0]) * scale,
    hips: m(spec.hips), chest: m(spec.chest), neck: m(spec.neck), head: m(spec.head),
    chin:m([spec.nose[0]-.28*spec.radii.skull[0],spec.nose[1]-.569*spec.radii.skull[1],0]),
    nose: m(spec.nose), jaw: m(spec.jaw), eyes: [-1, 1].map(s => m([spec.eye[0], spec.eye[1], s * spec.eye[2]])),
    ears: [-1, 1].map(s => m([spec.ear[0], spec.ear[1], s * spec.ear[2]])),
    tail: m(spec.tail), tailLength: spec.tailLength * scale,
    tailPoints: tailPoints.map(point => m(point)), tailWidth: spec.radii.tailZ[2] * 2 * scale,
    legs: rows, feet: rows.map(row => row[3]),
    toe: (spec.radii.foot[0]*.858+(key==='eurasian-beaver'||key==='alpine-marmot'?7:4.5))*scale,
  }
  const geometry = weightedGeometry(root, scale)
  const span = anchors.scale
  const focus = m([spec.head[0] * 0.12, key === 'eurasian-beaver' ? 4 : 0, 0])
  return {
    geometry, anchors, span, fit: spec.fit, foot: spec.foot,
    focus, key, lod: far ? 1 : 0,
    triangles: geometry.index.count / 3,
  }
}

export { keys as bankMammalKeys }
