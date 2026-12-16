import { Euler, Quaternion, Vector3 } from 'three'
import { clamp } from './frame.js'
const {sqrt,max}=Math

// Palette entries always map bind space directly into posed animal space.
// End points remain coincident even at a folded elbow or a raised hock.
export function solver(matrices) {
  const euler=new Euler(),q=new Quaternion()
  const ref=new Vector3(),rot=new Vector3(),to=new Vector3(),from=new Vector3()
  const unit=new Vector3(1,1,1),stretch=new Vector3()
  function apply(id,anchor,target,scale=unit) {
    rot.copy(anchor).multiply(scale).applyQuaternion(q)
    ref.copy(target).sub(rot)
    return matrices[id].compose(ref,q,scale)
  }
  function delta(id,anchor,target,x=0,y=0,z=0,scale=unit) {
    q.setFromEuler(euler.set(x,y,z,'YXZ'))
    return apply(id,anchor,target,scale)
  }
  function segment(id,a,b,A,B) {
    from.subVectors(b,a)
    to.subVectors(B,A)
    const length=max(1e-6,to.length())/from.length()
    q.setFromUnitVectors(from.normalize(),to.normalize())
    return apply(id,a,A,stretch.setScalar(length))
  }
  const axis=new Vector3(),pole=new Vector3()
  function elbow(a,b,c,A,C,B,front,side,rest,washing) {
    const ab=b.distanceTo(a),bc=c.distanceTo(b)
    axis.subVectors(C,A)
    const d=max(0.00001,axis.length())
    axis.divideScalar(d)
    const extension=clamp(d,Math.abs(ab-bc)+0.0001,ab+bc-0.0003)
    const along=(ab*ab-bc*bc+extension*extension)/(2*extension)
    const rise=sqrt(max(0,ab*ab-along*along))
    // At rest the folded knee points slightly away from the ribs.
    pole.set(front?-1:1,front?-0.12:-0.29,side*(0.058+0.32*rest)).projectOnPlane(axis).normalize()
    if(washing) pole.set(-0.6,-1,0.21).projectOnPlane(axis).normalize()
    B.copy(A).addScaledVector(axis,along*d/extension).addScaledVector(pole,rise)
  }
  return {delta,segment,elbow}
}
