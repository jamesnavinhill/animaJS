import { Color, MathUtils } from 'three'

// Mantle, breast, belly, crown, wing, tail, bill, tarsus, iris.
const swatches={
  robin:'75634b d75a1d ebdabc 75624a 594535 584739 291f1b 785248 331f16',
  blackbird:'242427 25262a 28292c 171619 1e1f23 16181d ffad22 47352b 46261a',
  'blue-tit':'879442 f3d844 f1d948 3278af 4479ac 416b98 302c2c 778290 191718',
  'great-tit':'7a873e f4d140 e3c537 16212b 465969 374452 222328 656972 161a1c',
  'house-sparrow':'8c5734 c9bca5 d3c8b7 787675 80452b 5c4936 312923 b27f67 281d18',
  wren:'865035 ab7554 bd9069 864924 6b391d 773b1c 524137 b87a49 382018',
  goldfinch:'a97843 e5ca9d ecdcca 201e22 181820 242125 d7af90 9a8175 2e1d16',
  chaffinch:'965333 ca7655 d99878 536782 242730 262833 6d7f91 8f7360 342019',
  yellowhammer:'9e662e f2c747 ead459 f5d83d 815332 725035 757372 a06e55 2c1e19',
  skylark:'957b51 c3a678 e7d9bb 967746 705438 614735 896953 ba8061 291d17',
  'white-wagtail':'8c9295 1d2529 edede0 1d2022 21242d 20212a 22252c 372929 272125',
  starling:'274644 244f46 3b2b47 203d3d 3e3537 242e32 e1a537 9e5447 503021',
  linnet:'8b5734 bc5844 d8c298 78716b 4a362c 4d3e37 736d68 9e7464 33221a',
  'tree-sparrow':'8c5734 d7c7a8 e5d4bc 803e21 8b4828 604533 2b241d ad7760 261914',
  'barn-swallow':'1c3455 b0522f ead8bd 1e3657 1c293f 15223d 2b201c 302225 1f1515',
  pheasant:'925225 9c4a26 673625 225448 94623e 997249 b6986c 786755 ca8e25',
  'pheasant-hen':'8b704e bda27d d1c39f 876c49 66543b 725c3f 766855 89735a 38261b',
  'grey-partridge':'705b40 a3a09a cbbd9b 8b482d 726b56 84482f 635547 776554 6a2c20',
  'common-quail':'927350 c69c69 d5c2a0 875f3d 866744 6c573f 6c5a48 80715b 35251b',
  capercaillie:'423833 245044 4e4941 2e3634 7d5238 3d3130 d3b777 4c4438 8b3c23',
  'black-grouse':'20242a 1f2930 242831 1f252c 28323a 11151b 34343c 403b3b bf3925',
  'hazel-grouse':'766047 9c7750 cab48d 684c39 705840 76614a 60544b 8c7053 b53c26',
  'rock-ptarmigan':'706759 c0b8a6 e2dfd7 79694f eeeae0 575049 514a42 5b4f44 9f2d22',
  'great-spotted-woodpecker':'1b1b1f e8dfbd d73b1c 181b20 191921 171b21 454045 68707a 4c3125',
  'green-woodpecker':'6d8a34 bbb66e d1cc8b ce3026 72853a 544f2d 45423a 647265 d8ceb8',
  jay:'aa7d67 cca188 d5a78c c19b83 342f30 242024 252326 a37866 8eabbc',
  nuthatch:'577990 e5b67c ca873c 5b7d93 45607a 354960 332f30 947054 39251b',
  'song-thrush':'776044 d9b684 e5d3b1 715437 695035 584831 796044 b27b55 392319',
  'wood-pigeon':'6b7180 b87a86 a89798 6a7382 5d6673 525766 de985a b45750 e0c47e',
  bullfinch:'777e86 e05b40 c94935 17171d 20222b 131920 232024 66524c 311e1b',
  cuckoo:'586673 6e7c7e e5ddd1 62717e 485262 414b58 54483b d99d32 e2aa28',
  'feral-pigeon':'808793 3b6660 6a727c 474d60 8a939e 40495b 343139 be594d de7626',
  'collared-dove':'ad9b85 c3afa2 d6c5ae b4a28f 897b6a 716966 302e2c a85855 883933',
  'house-martin':'263751 f4eee2 f3ece3 1c283d 222839 192433 281f22 b9afa1 32211b',
  swift:'332d2c 473e3b 403537 332b2a 272324 2a272b 171418 292222 211c19',
  magpie:'121b23 1c232b eeece3 17171a 183a4d 1e4140 1b1617 322727 301f1b',
  'carrion-crow':'22232b 252630 22232a 1c1d24 1a1b22 171921 16151b 242229 3c302e',
  jackdaw:'393b43 282734 2d2b37 21222c 24242d 151622 201d22 202126 b8d0d2',
  'black-redstart':'484855 24232a 575051 413e44 2b292a c7511c 211c1c 423b35 291d1c',
  buzzard:'604332 634535 cdaa79 654734 5a4131 86654c 3c3530 c58425 805234',
  'red-kite':'9a4f26 b26836 b45628 d3cabc 583c32 bd5927 302722 d99532 ead687',
  kestrel:'a96538 d5a26c e4c394 86858b a7592e 768696 272730 de9b23 321e1c',
  peregrine:'405467 f2e5c7 d2d2bf 202937 344758 364454 302a2b d3a023 241c18',
  sparrowhawk:'556371 c49263 e1c4a2 485468 435464 4b5864 3d3530 d19322 e6a832',
  'tawny-owl':'794526 be8350 d0ae80 855233 865331 7a5433 b89c6e aa7743 231818',
  'barn-owl':'ba8b5a e9e2cd f5efdc b48b61 ae8f69 967653 dcc7a0 b29369 241914',
  'eagle-owl':'765339 b57739 d3a067 996739 7e5128 735034 342c25 b39770 f68819',
  'white-stork':'f5f3e8 f8f4eb e2ded6 f3f2e9 282730 eeece5 c64425 cf4328 47332c',
  crane:'8e9193 878b89 7d7e80 2a2a2a 4d5358 393e40 b1a269 444340 b87839',
  'grey-heron':'879aab e8ece9 e6e4d8 eaece0 74899f 5a7285 e9a332 867649 efbd3f',
  'great-egret':'faf9ed fafaf6 f4f5f0 fffef9 eff2ea e8eae5 e9a625 292c32 e0c247',
  kingfisher:'088ebb dc732c e87f30 0c687d 126a8b 0b84a3 22232b d44925 211617',
  'black-headed-gull':'b6bdc2 f9f7f0 f7f6f1 492e28 b6c1ca e7e8e7 9a251c b54130 261f20',
  'common-tern':'9aaebc ecf1f3 f3f5f0 1d242b 99aabd e9ecee cb4023 ce3727 241816',
  cormorant:'26302d 212f30 1b2428 1a2327 423d35 252625 858072 2a2929 3d9b8a',
  mallard:'827868 673525 b6b5aa 0c533f 645846 242a28 d3ad36 e36a26 46281d',
  'mute-swan':'f9f8ed f7f6ee f3f4ea fbfaf3 ecefeb f1f0eb d8692e 3d3530 291e18',
  'greylag-goose':'766854 a49985 c8bdad 9d9281 645c52 443e39 e89845 d77969 5f3f26',
  'canada-goose':'745c46 a99070 c9bba1 1a1c22 4e4235 211e23 18191d 36312d 312524',
  coot:'2b3034 272b2f 242931 14171b 2e3439 1e2529 f0eadd 8b9b66 9b201a',
  moorhen:'4f3729 272832 292c31 1c2028 49372e 24242c c5221d 9b9e53 992d21',
  'great-crested-grebe':'4b3b32 eae4d7 f3f1e9 211d20 423b35 262224 ba7666 6a745e b52415',
  'tufted-duck':'1b1b26 252332 f8f7ed 30253e 1e2025 211d1e 8293a4 788189 f4c827',
}
const signs = {
  'great-tit':0xe1e6d9,'blue-tit':0xe7e6d4, chaffinch:0xe6e1d3, nuthatch:0x26303d,
  'wood-pigeon':0xe9ebe8, magpie:0xf9f8ef, 'great-spotted-woodpecker':0xebe7da,
  goldfinch:0xf1c22a, jay:0x4985c6, 'black-redstart':0xe4ddcd, starling:0x987a4a,
  'collared-dove':0x615142, 'white-wagtail':0xf6f5ea, mallard:0x3c489c,
  'tufted-duck':0xf5f2e5, 'barn-swallow':0xf7f4e3, 'house-martin':0xf3f2ed,
  'black-grouse':0xf2eee3, capercaillie:0xe5ddd1, 'rock-ptarmigan':0x2d2926,
}
const milk=0xf5f0dc, soot=0x171820, red=0xc1231e
const palette=new Map()
const color=h=>{
  if(!palette.has(h)) palette.set(h,new Color(h))
  return palette.get(h)
}
const smooth=(a,b,x)=>MathUtils.smoothstep(x,a,b)
export function plumage(entry) {
  const {key:k}=entry
  const gamebirdProfiles={
    'pheasant-hen':'pheasant','grey-partridge':'partridge','common-quail':'quail',
    capercaillie:'capercaillie','black-grouse':'grouse','hazel-grouse':'hazel','rock-ptarmigan':'ptarmigan',
  }
  const t=gamebirdProfiles[k]??entry.profile
  const [back,chest,belly,crown,wing,tail,bill,legs,iris]=swatches[k].split(' ').map(s=>parseInt(s,16))
  const owl=t==='owl', hunter=entry.pack==='raptors'
  const striped=['wren','woodpecker','hawk','cuckoo','pheasant','partridge','quail','hazel','ptarmigan'].includes(t)
  const streaked=['wren','lark','owl','soar','kite','falcon','finch','quail','ptarmigan'].includes(t)
  const tit=k==='great-tit'||k==='blue-tit'
  const cheek=k==='house-sparrow'||k==='tree-sparrow'
  const tint=new Color()
  function head(x,y,z) {
    z=Math.abs(z)
    let h=crown
    if (tit) {
      const blue=k==='blue-tit'
      const line=0.112-0.163*(x-0.31)**2+0.028*x
      const bib=-0.566+0.68*(x+0.055)**2
      const cheek=((x-0.145)/0.88)**2+((y+0.112-0.24*x)/(blue?0.619:0.51))**2
      if (blue) h=0x182940
      if (cheek<1&&y>bib&&z>0.32) h=milk
      if (blue) {
        if (y>line&&y<0.63+0.16*x*x&&x>-0.536-y*0.52) h=milk
        if (y>0.686-0.124*(1-z)) h=crown
        if (Math.abs(y-line)<0.077-0.025*x || y< -0.32&&x>0.74) h=0x12213a
      }
    } else if (cheek) {
      if(y<0.19+0.07*x && x>-0.7+0.16*y*y) h=k==='house-sparrow'?0xcac0a6:milk
      if (y>0.05+0.11*x && z>0.712-0.16*x) h=0x76361e
      if ((x>0.22 && Math.abs(y-0.09+0.32*(x-0.33)**2)<0.14)||(x>0.57+0.29*y&&y<-0.165)||
        (k==='tree-sparrow' && (x+0.016)**2+(y+0.12)**2<0.067)) h=soot
    } else if (k==='robin') {
      const d=x+0.112-0.591*y-0.16*y*y
      if (d>-0.181&&y<0.51+0.29*x) h=0x827567
      if (d>0&&y<0.42+0.32*x) h=chest
      if ((x-0.37)**2+1.68*(y-0.11)**2<0.043) h=0x97411c
    } else if (k==='goldfinch') {
      h=(x+0.075+0.2*y)**2+0.31*(y+0.087)**2<0.274?milk:soot
      if (x>0.281+0.31*(y-0.09)**2 && y<0.427+0.412*x) h=red
      if (x>0.24&&y>0.17-0.24*x&&y<0.11+0.146*(1-x)) h=soot
    }
    else if (k==='chaffinch' && y<0.19-0.51*(1-x)**2+0.22*z && x>-0.36) h=chest
    else if (k==='linnet' && x>0.11 && y>0.74) h=0xb33330
    else if (k==='white-wagtail' && y>-0.3 && x>-0.38) h=milk
    else if (k==='jackdaw' && x<-0.28 && y<0.6) h=0x82858a
    else if (k==='barn-swallow' && x>0.13 && y<0.45) h=chest
    else if (k==='house-martin' && y< -0.19 && x>0.12) h=milk
    else if (k==='swift' && x>0.4 && y< -0.36) h=0xa39387
    else if (k==='pheasant' && (x-0.33)**2+(y-0.08)**2<0.19) h=red
    else if (k==='pheasant-hen') {
      if (y>0.48) h=0x9a784f
      if (y<0.2 && y>-0.31 && x>0.04) h=0xd3c39e
      if (Math.abs(y-(0.105-0.115*x))<0.058 && x>0.12) h=0x48372b
    } else if (k==='grey-partridge') {
      if (x>0.28 && y<0.42 && y>-0.31) h=0xc35b2d
      if (x>0.18 && y>0.43) h=0x735336
      if (Math.abs(y+0.12-0.17*x)<0.047 && x<0.46) h=milk
    } else if (k==='common-quail') {
      const crownLine=0.36+0.12*Math.cos(8*x)
      if (y>crownLine) h=0xcbb38b
      if (Math.abs(y-(0.4+0.09*Math.sin(13*x)))<0.06) h=0x574332
      if (x>0.16 && y<0.01 && y>-0.39) h=0x372a25
      if (x>0.28 && y< -0.02 && y> -0.33) h=0xd5c8ac
    } else if (k==='capercaillie') {
      h=y>0.58?0x343b3b:0x34433f
      if (y< -0.04 && x<0.32) h=0x1e4a42
    } else if (k==='black-grouse') {
      h=y>0.66?0x22282e:0x1a2027
      if (y< -0.3 && x>0.42) h=0x262d31
    } else if (k==='hazel-grouse') {
      if (y>0.46) h=0x8c6546
      if (x>0.16 && y<0.03 && y>-0.36) h=0x292321
      if (x>0.22 && y<0.03 && y>-0.34 && Math.abs(y+0.17)<0.044) h=milk
    } else if (k==='rock-ptarmigan') {
      h=y>0.58?0x706453:0xe0ded4
      if (Math.abs(y-(0.12+0.08*Math.sin(9*x)))<0.061 && x>0.02) h=0x554b3c
    }
    else if (t==='woodpecker') {
      if (k==='green-woodpecker') h=y>0.44?red:y< -0.17?0xd4c59d:soot
      else if (y<0.49 && x>-0.55 || x>0.48) h=milk
      if (k==='great-spotted-woodpecker'&&x<-0.41&&y>0.37&&y<0.78) h=red
      if ((x<0.63&&Math.abs(y-0.08)<0.13) || (y<-0.12&&Math.abs(x-0.32-y*0.36)<0.121)) h=soot
    } else if (k==='nuthatch') h=y<0.17&&y>-0.071?soot:y<0?milk:crown
    else if (k==='jay' && Math.abs(x-0.4-y*0.24)<0.12&&y<-0.2) h=soot
    else if (k==='kingfisher') {
      if (y>0.172&&Math.cos(31*x+7*y)*Math.sin(19*z+13*y)>0.03) h=0x1497a5
      if (y<0.146-0.186*x*x&&y>-0.303-0.197*x&&x>-0.281) h=chest
      if (y< -0.31-0.32*x&&x>0.075) h=milk
      if (Math.abs(y+0.138+0.136*x)<0.123&&x< -0.245&&x>-0.811) h=milk
      if (Math.abs(y-0.068+0.143*(0.39-x)**2)<0.094&&x>0.086) h=0x193043
    } else if (k==='common-tern' && y<0.05) h=milk
    else if (k==='grey-heron' && y<0.46 && y>0 && x<0.56) h=soot
    else if (k==='crane') h=y>0.78?red:x<-0.37?milk:crown
    else if (k==='canada-goose' && y<0.04 && x>-0.46 && x<0.46) h=milk
    else if (k==='mute-swan' && x>0.39 && y<0.27 && y>-0.21) h=soot
    else if ((k==='moorhen'||k==='coot')&&x>0.85&&y>0) h=bill
    else if (k==='great-crested-grebe') h=y>0.22?soot:x>0.12?milk:y>-0.59?0x9c461d:soot
    else if (k==='cormorant'&&x>0.27&&y<0.087) h=y< -0.4?milk:0xda9828
    else if (owl) {
      const d=(z-0.33)**2+(y*0.56+0.008)**2
      if(x>0.38) h=k==='barn-owl'?milk:d<0.098?(k==='eagle-owl'?0x9a6636:0xb88451):0x57321d
      if (x>0.58 && d<0.031) h=0x3f261d
      if (k==='barn-owl' && x>0.31&&x<0.45) h=0x8c4a25
    } else if (hunter) {
      if(y< -0.077+0.084*x&&x>0.14+0.243*y) h=k==='peregrine'?milk:0xd9bd91
      if(k==='kestrel'&&y< -0.114&&x>0.036+0.456*y) h=0xebd2a6
      if (t==='falcon'&&Math.abs(x-0.36-y*0.252)<(k==='kestrel'?0.105:0.19)*(1+0.69*y)&&y<0.14) h=soot
      if (k==='kestrel'&&Math.abs(y-0.349+0.268*(x-0.312)**2)<0.058&&x> -0.282) h=0xbcb2a2
      if (k==='kestrel'&&y>0.34&&Math.sin(41*x+6*z)*Math.cos(23*y+3*x)>0.804) h=0x595054
    } else if ((k==='wren'||k==='skylark'||k==='song-thrush')&&Math.abs(y-0.339+0.158*(x-0.245)**2)<0.068*(1-0.48*x)) h=0xe6d7a9
    return color(h)
  }
  function body(x,y,z) {
    z=Math.abs(z)
    tint.copy(color(belly)).lerp(color(chest),smooth(-0.4,0.49,x+0.55*y))
      .lerp(color(back),smooth(-0.28,0.23,y-0.45*x))
    if (k==='great-tit'&&z<0.174&&y<0.3) return color(soot)
    if (k==='robin'&&x>0.47&&y<0.6) return color(chest)
    if ((cheek || k==='white-wagtail')&&x>0.72&&z<0.53) return color(soot)
    if (k==='house-martin'&&x< -0.65) return color(milk)
    if (k==='barn-swallow'&&x>0.445&&x<0.82) return color(soot)
    if (k==='kingfisher' && y>0.54 && z<0.36) return color(0x24b6ce)
    if (k==='black-redstart'&&x<-0.59) return color(tail)
    if (k==='wood-pigeon'&&x>0.56&&y>0.35&&y<0.72) return color(milk)
    if (k==='collared-dove'&&Math.abs(x-0.63)<0.073&&y>0.37) return color(soot)
    if (k==='pheasant-hen') {
      const scale=0.51+0.49*Math.sin(46*x+17*z+4*Math.sin(12*y))
      const barred=y>0.02&&Math.sin(31*x+7*z)>0.42
      tint.multiplyScalar(barred?0.57:0.87+0.22*scale)
      if(y< -0.45) tint.lerp(color(0xd7c8a4),0.38)
      return tint
    }
    if (k==='grey-partridge') {
      const horse=((x-0.12)/0.42)**2+((y+0.37)/0.24)**2
      if (horse<1 && horse>0.31 && y< -0.17) return color(0x302a27)
      if (Math.abs(z)>0.58&&x>-0.76&&x<0.72) {
        const bars=Math.sin(30*x+7*y+5*z)
        if(bars>0.16) return color(bars>0.64?0xb15b3b:0x70553e)
      }
      if(y>0.28&&Math.sin(28*x+13*z)>0.39) tint.multiplyScalar(0.7)
      return tint
    }
    if (k==='common-quail') {
      if(y>0.11) {
        const streak=Math.sin(39*x+5*Math.sin(9*z))*Math.cos(22*z+8*y)
        if(streak>0.16) tint.lerp(color(0x49382d),0.67)
        else if(streak< -0.69) tint.lerp(color(0xd1bb93),0.58)
      }
      if(y< -0.44&&Math.abs(z)<0.42) return color(0x6d5541)
      return tint
    }
    if (k==='capercaillie') {
      if(y<0.11&&x> -0.45&&x<0.63) return color(0x214c43)
      if(y>0.3&&Math.sin(27*x+13*z)*Math.cos(19*y)>0.71) tint.lerp(color(0xb7a58d),0.72)
      return tint
    }
    if (k==='black-grouse') {
      tint.lerp(color(0x31424d),0.21+0.09*Math.cos(13*x+5*z))
      if(y< -0.5&&Math.abs(z)<0.53&&Math.sin(21*x+9*z)>0.38) tint.lerp(color(0x3e454c),0.32)
      return tint
    }
    if (k==='hazel-grouse') {
      const fleck=Math.sin(42*x+11*z+5*y)*Math.cos(25*z-9*x)
      if(fleck>0.38) tint.lerp(color(0x4b382d),0.61)
      else if(fleck< -0.74) tint.lerp(color(0xe5d6b7),0.7)
      if(y< -0.52) tint.lerp(color(0xe6dcc4),0.55)
      return tint
    }
    if (k==='rock-ptarmigan') {
      if(y>0.11) {
        const mottling=Math.sin(39*x+13*z)*Math.cos(28*y-7*z)
        if(mottling>0.16) tint.lerp(color(0x554c40),0.74)
        else if(mottling< -0.66) tint.lerp(color(0xdad7ca),0.62)
      }
      if(y< -0.39) return color(0xe3e0d7)
      return tint
    }
    if(k==='starling' && Math.sin(24*x+3*y)*Math.sin(27*y+9*z)>0.87) return color(0xdec99a)
    if (k==='song-thrush' && y<0.33 && x>-0.32 && Math.cos(24*x+4*z)*Math.sin(21*y+7*x)>0.56) return color(0x50321d)
    if ((k==='cuckoo'||k==='sparrowhawk'||k==='peregrine') && x<0.62 && y<0.16 &&
      Math.cos(36*x+6*y)>0.46) return color(k==='sparrowhawk'?0x914218:0x453e3b)
    if (streaked&&y<0.13&&k!=='barn-owl' && Math.sin(z*30+6*x)*Math.cos(15*x+3*y)>0.49) tint.multiplyScalar(0.56)
    return tint
  }
  function panel(u,v,open=false) {
    const sign=signs[k]
    let h=wing
    if (k==='pheasant-hen') {
      h=(Math.sin(28*u+9*v)+0.4*Math.sin(41*v-3*u)>0.35)?0x45372d:0x9b805b
      if(u>0.59&&Math.sin(34*u+5*v)>0.1) h=0xe0d0aa
    } else if(k==='grey-partridge') {
      h=v>0.63?0x87503a:0x766c57
      if(Math.sin(31*u+17*v)>0.59) h=0xc5ac83
    } else if(k==='common-quail') {
      h=(Math.sin(29*u+11*v)*Math.cos(23*v-3*u)>0.12)?0x594532:0xb39465
      if(u>0.66&&v>0.72) h=0x786044
    } else if(k==='capercaillie') {
      h=u<0.19&&v>0.31&&v<0.83?0xd9d4c7:0x735139
      if(u>0.65&&Math.sin(23*u+9*v)>0.78) h=0x403833
    } else if(k==='black-grouse') {
      h=(Math.abs(v-0.43)<0.074||Math.abs(v-0.57)<0.044)?0xe8e5db:0x252c32
      if(open&&u>0.79) h=0xe8e5db
    } else if(k==='hazel-grouse') {
      h=(Math.sin(28*u+13*v)>0.18)?0x4c3a2f:0x987653
      if(Math.abs(v-0.69)<0.066&&u>0.38) h=0xd3c5a6
    } else if(k==='rock-ptarmigan') {
      h=u>0.82||u<0.14&&v>0.72?0x393631:0xe7e4dc
      if(u>0.55&&Math.sin(31*u+9*v)>0.61) h=0x8c806a
    } else if (k==='white-stork') h=v>0.53||u>0.65?soot:milk
    else if(k==='magpie') h=(open?u>0.45&&u<0.84&&v<0.86:u<0.45&&v<0.61)?milk:wing
    else if(k==='mallard' && v>0.43&&v<0.88&&u>0.32&&u<0.68) h=u<0.39||u>0.626?milk:sign
    else if(k==='goldfinch'&&u>0.34&&u<0.63) h=sign
    else if(k==='jay' && u>0.12&&u<0.55 &&v>0.21) h=Math.sin(87*u)>0.47?soot:sign
    else if(k==='feral-pigeon' && (Math.abs(u+0.16*v-0.55)<0.055||Math.abs(u+0.1*v-0.78)<0.044)) h=soot
    else if(k==='great-spotted-woodpecker' && (u<0.47&&v<0.61||Math.sin(29*u)*Math.cos(12*v)>0.32)) h=milk
    else if (k==='starling'&&Math.sin(u*48)*Math.cos(33*v)>0.79) h=0xc9a477
    else if (k==='black-headed-gull' && u>0.72) h=v>0.47||u>0.95?soot:milk
    else if (k==='common-tern' && u>0.79) h=v>0.39?0x3f4855:milk
    else if (k==='red-kite'&&u>0.51&&u<0.81 &&v<0.79) h=milk
    else if (k==='kingfisher'&&Math.sin(36*u+12*v)*Math.cos(v*24)>0.396) h=0x41b9cd
    else if (k==='kestrel'&&u<0.63&&v<0.64&&Math.sin(45*u-9*v)*Math.cos(28*v+5*u)>0.448) h=0x39211b
    else if (k==='kestrel'&&(u>0.65||v>0.78)) h=0x4c3730
    else if (sign && Math.abs(u+0.18*v-0.514)<0.063 && (!open||!['barn-swallow','house-martin'].includes(k))) h=sign
    else if ((cheek||k==='chaffinch'||k==='bullfinch') && Math.abs(u+0.18*v-0.352)<0.041) h=0xd6c6ab
    else if ((hunter||t==='crane'||t==='heron')&&u>0.72) h=0x362d2a
    else if(k==='green-woodpecker'&&u>0.72) h=0x474734
    tint.copy(color(h))
    if ((striped||hunter||t==='lark') && Math.sin(32*u+v*5)>0.3) tint.multiplyScalar(0.68)
    return tint
  }
  return {head,body,panel,wing,tail,bill,legs,iris,back,crown,chest,belly,striped,hunter}
}
