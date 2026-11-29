// The new pose observer must leave the log course identical at every tick.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const LagoonPhysics = require('../src/physics.js');
const {SwimmerRig, samplePaddles} = require('../src/swimmer.js');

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
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify({runs}, null, 2) + '\n');
console.log(JSON.stringify({runs}));
