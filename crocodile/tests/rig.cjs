// The new pose observer must leave the log course identical at every tick.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const LagoonPhysics = require('../src/physics.js');
const {SwimmerRig, samplePaddles} = require('../src/swimmer.js');
const {engine} = require('./common.cjs');

function replay(hz) {
  const reference = new LagoonPhysics();
  const world = new LagoonPhysics();
  const rig = new SwimmerRig(world);
  const tick = (solved, dx, dz, dt) => rig.step(solved, dx, dz, dt);
  let previousPhase = 0, framesWithContact = 0, peakLoad = 0, maxPaddleChange = 0;
  let firstDetached = null, retainedAfterRelease = false, unloadedBeforeNextContact = false;
  for (let frame = 0; frame < 7 * hz; frame++) {
    const input = {dx: +(frame >= .2 * hz && frame < 2 * hz), dz: frame < .2 * hz ? -1 : 0};
    const barePose = reference.advance(1 / hz, input);
    const solved = world.advance(1 / hz, input, tick);
    assert.deepEqual(solved, barePose);
    const {a, ripples} = rig.pose(world, solved);
    assert.equal(a.x, solved.croc.x);
    assert.equal(a.z, solved.croc.z);
    assert.equal(a.yaw, solved.croc.yaw);
    assert.ok(a.phase >= previousPhase);
    previousPhase = a.phase;
    if (solved.contacts.some(c => c.kind === 'croc-log')) framesWithContact++;
    peakLoad = Math.max(peakLoad, a.braceLoad);
    if (solved.time > 2 && solved.time < 4 && a.braceLoad < .005) unloadedBeforeNextContact = true;
    const free = samplePaddles(a.phase, a.effort, 0, 0);
    a.paddles.forEach((v, i) => {maxPaddleChange = Math.max(maxPaddleChange, Math.abs(v - free[i]));});
    if (!firstDetached && solved.time > 1.83 && ripples.length) firstDetached = {...ripples[ripples.length - 1]};
    if (firstDetached && solved.time > 2.1) {
      const mark = ripples.find(r => r.id === firstDetached.id);
      if (mark) {
        assert.deepEqual(mark, firstDetached);
        retainedAfterRelease = true;
      }
    }
  }
  assert.equal(world.finishCount, 1);
  assert.ok(framesWithContact > 0 && peakLoad > .6 && maxPaddleChange > .08);
  assert.ok(retainedAfterRelease);
  assert.ok(unloadedBeforeNextContact);
  world.reset();
  rig.reset(world);
  for (let i = 0; i < hz; i++) world.advance(1 / hz, {}, tick);
  const reset = rig.pose(world, world.pose());
  assert.equal(reset.a.braceLoad, 0);
  assert.equal(reset.ripples.length, 0);
  assert.equal(world.finishCount, 0);
  return {hz, identicalPhysicsFrames: hz * 7, framesWithContact, peakLoad, maxPaddleChange, retainedAfterRelease};
}

const runs = [30, 60, 120].map(replay);

// Start on the sand at each growth stage and steer toward open water. Read
// the same interpolated feet that the two renderers receive each frame.
const shore = engine();
for (const stage of shore.EVOLUTION) {
  const world = new shore.LagoonPhysics();
  new shore.LagoonAdventure(world, {xp:stage.xp,croc:{x:5.25,z:-3.50,yaw:Math.PI/2}});
  const rig = new shore.SwimmerRig(world);
  let dryStride = false, crossing = false, wakeResumed = false, lastGround = 1;
  for (let frame = 0; frame < 360; frame++) {
    const pose = world.advance(1/120, {dz:1}, (w, dx, dz, dt) => rig.step(w, dx, dz, dt));
    const {a,wake} = rig.pose(world, pose);
    assert.ok(Math.abs(a.ground - lastGround) < .12, stage.id + ' shoreline transition');
    lastGround = a.ground;
    if (a.ground === 1) {
      assert.equal(wake.k, 0);
      assert.equal(a.swim, 0);
      assert.ok(a.y > .10);
      const feet = a.paddles;
      assert.equal(feet[1], feet[10]);
      assert.equal(feet[4], feet[7]);
      if (Math.abs(feet[1] - feet[4]) > .12) dryStride = true;
    } else if (a.ground > 0) crossing = true;
    else if (a.swim > .5 && wake.k > .1) wakeResumed = true;
  }
  assert.ok(dryStride && crossing && wakeResumed, stage.id + ' walks, wades and swims');
}
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({runs}, null, 2) + '\n');
console.log(JSON.stringify({runs}));
