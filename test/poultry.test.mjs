import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { animalSpecies } from '../src/animals.js'
import { buildPoultry, poultryKeys } from '../tools/poultry.mjs'

const expected=['rooster','hen','chick','turkey','guinea-fowl','domestic-duck','domestic-goose']
const parts=['body','head','neck','tail','mantle','armL','handL','armR','handR','feet']

function triangles(model) {
  let total=0
  for(const joint of model.root.children) {
    joint.traverse(object=>{
      if(!object.isMesh)return
      total+=(object.geometry.index?.count??object.geometry.attributes.position.count)/3*(joint.userData.copies??1)
    })
  }
  return total
}

function geometryFinite(model,key) {
  for(const joint of model.root.children) {
    assert.ok(joint.name,key+' part name')
    assert.ok(joint.position.toArray().every(Number.isFinite),key+'/'+joint.name+' pivot')
    let meshes=0
    joint.traverse(object=>{
      if(!object.isMesh)return
      meshes++
      const {geometry}=object
      const p=geometry.attributes.position
      assert.ok(p&&p.count>0,key+'/'+joint.name+' positions')
      for(let i=0;i<p.count;i++) assert.ok(Number.isFinite(p.getX(i)+p.getY(i)+p.getZ(i)),key+'/'+joint.name)
      assert.ok((geometry.index?.count??p.count)>=3,key+'/'+joint.name+' triangles')
      assert.equal((geometry.index?.count??p.count)%3,0,key+'/'+joint.name+' triangle indices')
    })
    assert.ok(meshes>0,key+'/'+joint.name+' mesh')
  }
}

test('poultry builder covers seven catalog keys and rejects others',()=>{
  assert.deepEqual(poultryKeys.slice().sort(),expected.slice().sort())
  for(const key of poultryKeys) {
    const entry=animalSpecies[key],model=buildPoultry(key)
    assert.equal(entry.kind,'bird',key)
    assert.equal(entry.pack,'poultry',key)
    assert.ok(model.span>0&&model.fit>0&&model.foot<0,key)
    assert.ok(Math.abs(model.span-entry.span)<1e-12,key+' span')
    assert.ok(model.anchors.stand[1]===model.foot,key+' standing foot')
    assert.deepEqual(model.root.children.map(joint=>joint.name),parts,key+' part order')
    assert.equal(model.root.children.find(joint=>joint.name==='feet').userData.copies,2,key+' paired feet')
    assert.equal(Boolean(model.anchors.webbed),key==='domestic-duck'||key==='domestic-goose',key+' webbed feet')
    geometryFinite(model,key)
  }
  assert.throws(()=>buildPoultry('pheasant'),RangeError)
})

test('near and far LODs preserve exact rigid part pivots and host anchors',()=>{
  for(const key of poultryKeys) {
    const near=buildPoultry(key,false),far=buildPoultry(key,true)
    assert.deepEqual(near.anchors,far.anchors,key+' anchors')
    assert.deepEqual(near.root.children.map(joint=>[joint.name,joint.position.toArray()]),
      far.root.children.map(joint=>[joint.name,joint.position.toArray()]),key+' pivots')
    assert.deepEqual(near.root.children.map(joint=>joint.userData.copies),
      far.root.children.map(joint=>joint.userData.copies),key+' copy count')
    near.root.updateMatrixWorld(true);far.root.updateMatrixWorld(true)
    assert.ok(Math.abs(new T.Box3().setFromObject(near.root).min.y-near.foot)<1e-4,key+' near foot anchor')
    assert.ok(Math.abs(new T.Box3().setFromObject(far.root).min.y-far.foot)<1e-4,key+' far foot anchor')
    assert.ok(triangles(near)<=36000,`${key} near ${triangles(near)}`)
    assert.ok(triangles(far)<=2400,`${key} far ${triangles(far)}`)
    assert.ok(near.anchors.head[0]<near.anchors.beak[0],key+' beak ahead of head')
    assert.ok(near.anchors.tail[0]<near.anchors.feet[0],key+' tail behind foot')
    geometryFinite(far,key+' far')
  }
})

test('galliform wings articulate while webbed feet remain in the waterbird rig contract',()=>{
  for(const key of poultryKeys) {
    const model=buildPoultry(key)
    const armL=model.root.children.find(joint=>joint.name==='armL')
    const handL=model.root.children.find(joint=>joint.name==='handL')
    const armR=model.root.children.find(joint=>joint.name==='armR')
    const handR=model.root.children.find(joint=>joint.name==='handR')
    assert.ok(Math.abs(armL.position.z+armR.position.z)<1e-12,key+' mirrored shoulders')
    assert.ok(Math.abs(handL.position.z+handR.position.z)<1e-12,key+' mirrored wrists')
    assert.ok(Math.abs(handL.position.z)>Math.abs(armL.position.z),key+' separated wing bones')
    assert.ok(model.anchors.width[0]>0&&model.anchors.width[1]>0&&model.anchors.width[2]>0,key+' width anchors')
    if(key==='domestic-duck'||key==='domestic-goose') assert.deepEqual(model.anchors.webbed,[1],key)
  }
})
