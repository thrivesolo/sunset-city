'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const {load}=require('./simulation.cjs');
const {worldData,createCollisionWorld,streetEcho,reflectionRanges}=load('streetEcho,reflectionRanges');
const city=createCollisionWorld(worldData());
const total=signals=>signals.reduce((s,t)=>s+t.level,0);
const stereo=signals=>signals.reduce((s,t)=>s+t.level*t.balance,0);

test('the open sea, Ocean Drive, a downtown street and the diner sound progressively more enclosed',()=>{
  const at=(x,z,inside=false)=>total(streetEcho(city,{x,z,y:0},0,inside));
  const sea=at(120,50),beach=at(5.9,61.64),street=at(-95,-263),room=at(-65,72,true);
  assert.equal(sea,0);
  assert.ok(sea<beach&&beach<street&&street<room&&room<.5);
  const boat={x:-480,z:0,y:0,kind:'boat'};
  assert.ok(at(-480,0)<total(streetEcho(city,boat,0)));
  assert.equal(total(streetEcho(city,{x:-480,z:0,y:7.65},0)),0);
});
test('turning the camera reverses the reflection but leaves its energy and timing unchanged',()=>{
  const p={x:5.9,z:61.64,y:0};
  const faces=streetEcho(city,p,0),back=streetEcho(city,p,Math.PI);
  assert.ok(stereo(faces)<-.02&&stereo(back)>.02);
  assert.deepEqual(faces.map(t=>t.level),back.map(t=>t.level));
  assert.ok(Math.abs(stereo(faces)+stereo(back))<1e-8);
});
test('short, removed or overhead obstacles and openings do not produce solid wall reflections',()=>{
  const face={x:9,z:0,h:5,d:2,w:.5};
  const grid=createCollisionWorld({bounds:[face],ramps:[]}),p={x:0,y:0,z:0};
  const echo=()=>streetEcho(grid,p,0),taps=echo();
  assert.ok(total(taps)>.01);
  const distance=taps.reduce((s,t,i)=>s+t.level*reflectionRanges[i],0)/total(taps);
  assert.ok(distance>7.9&&distance<9.1);
  grid.disable(face);assert.equal(total(echo()),0);
  grid.disable(face,false);face.h=.85;assert.equal(total(echo()),0);
  face.h=8;face.low=4;assert.equal(total(echo()),0);
  face.low=0;face.d=.6;assert.equal(total(echo()),0);
});
