// Replay digital movement inputs from the public starting state. This test never
// writes a body transform or supplies a success flag to the controller.
'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const simPath = require.resolve('../src/physics.js');
const LagoonPhysics = require(simPath);
const degrees = angle => angle * 180 / Math.PI;
const rounded = value => +value.toFixed(4);

// Polygonal measurement independent of the simulation's gate detector.
// A 64-segment semicircle at this radius has <0.0001 world units of chord error.
function logOutline(body) {
  const points = [];
  const c = Math.cos(body.yaw), s = Math.sin(body.yaw);
  const arm = body.length / 2 - body.radius;
  for (const sign of [1, -1]) {
    for (let j = 0; j <= 64; j++) {
      const a = Math.PI * (j / 64 - sign * 0.5);
      const u = sign * arm + body.radius * Math.cos(a);
      const v = body.radius * Math.sin(a);
      points.push([body.x + u * c - v * s, body.z + u * s + v * c]);
    }
  }
  return points;
}

function clearanceAtGate(log, rocks) {
  const plane = rocks[0].x;
  const left = log.x - .5 * log.length, right = log.x + .5 * log.length;
  if (left > plane || right < plane) return null;
  const top = rocks[0].z + rocks[0].radius, bottom = rocks[1].z - rocks[1].radius;
  const pts = logOutline(log), cuts = [];
  for (let j = 0; j < pts.length; j++) {
    const p = pts[j], q = pts[(j + 1) % pts.length];
    if ((p[0] < plane) === (q[0] < plane)) continue;
    cuts.push(p[1] + (q[1] - p[1]) * (plane - p[0]) / (q[0] - p[0]));
  }
  if (!cuts.length) return null;
  return Math.min(Math.min(...cuts) - top, bottom - Math.max(...cuts));
}

function runRoute(upSeconds, rightSeconds, hz) {
  const world = new LagoonPhysics(), start = world.pose();
  const upFrames = Math.round(upSeconds * hz), rightFrames = Math.round(rightSeconds * hz);
  let firstMotion = null, quarterSecond = null, releasedX = null, lastContact = null;
  let minClearance = Infinity, cuts = 0, pastGate = null, finish = null;
  for (let i = 0; i < 20 * hz; i++) {
    const p = world.advance(1 / hz, {dx: +(i >= upFrames && i < upFrames + rightFrames),
      dz: i < upFrames ? -1 : 0, stroke: false});
    if (firstMotion === null && p.log.vx > .1) firstMotion = p.time;
    if (firstMotion !== null && quarterSecond === null && p.time + 1e-9 >= firstMotion + .25) {
      quarterSecond = {xDisplacement: rounded(p.log.x - start.log.x), yawDegrees: rounded(degrees(p.log.yaw - start.log.yaw))};
    }
    if (p.contacts.some(c => c.kind === 'croc-log')) lastContact = p.time;
    if (i === upFrames + rightFrames) releasedX = p.log.x;
    const clearance = clearanceAtGate(p.log, p.rocks);
    if (clearance !== null) {cuts++; minClearance = Math.min(minClearance, clearance);}
    const leftTip = p.log.x - (p.log.length / 2 - p.log.radius) * Math.abs(Math.cos(p.log.yaw)) - p.log.radius;
    if (leftTip > p.rocks[0].x && pastGate === null) pastGate = p.time;
    if (p.gap.passed && finish === null) finish = p.time;
    if (pastGate !== null && finish !== null) {
      return {hz,upSeconds,rightSeconds,finishSeconds:rounded(finish),wholeLogClearSeconds:rounded(pastGate),
        samplesAcrossAperture:cuts, minimumEdgeClearance:rounded(minClearance),
        xTravelAfterRelease:rounded(p.log.x - releasedX),lastCrocLogContactSeconds:rounded(lastContact),
        initialResponse:quarterSecond};
    }
  }
  assert.fail(`Route failed with Up for ${upSeconds} s and Right for ${rightSeconds} s at ${hz} Hz`);
}

const canonical = runRoute(.2, 1.8, 60);
const centerPush = runRoute(0, 1.8, 60);
const rates = [30, 60, 120].map(hz => runRoute(.2, 1.8, hz));
const tolerances = [.14, .2, .27].flatMap(up => [1.5, 1.8, 2.1].map(right => runRoute(up, right, 60)));
for (const r of [canonical, centerPush, ...rates, ...tolerances]) {
  assert.ok(r.samplesAcrossAperture > 10, 'sampled multiple sections of the traversing log');
  // A resting body tolerates a small penetration into a stone.
  assert.ok(r.minimumEdgeClearance >= -.012, 'actual gate aperture was respected');
  assert.ok(Math.abs(r.finishSeconds - r.wholeLogClearSeconds) < 2 / r.hz + .002, 'completion matches total clearance');
}
assert.ok(Math.max(...rates.map(r => r.finishSeconds)) - Math.min(...rates.map(r => r.finishSeconds)) < .05);
assert.ok(canonical.xTravelAfterRelease > 2);
assert.ok(canonical.initialResponse.yawDegrees > centerPush.initialResponse.yawDegrees * 2.5);
assert.deepEqual(runRoute(.2, 1.8, 60), canonical);
const idle = new LagoonPhysics(), initial = idle.pose();
for (let i = 0; i < 60 * 60; i++) idle.advance(1 / 60, {});
assert.equal(idle.pose().finishCount, 0);
const drift = Math.hypot(idle.pose().log.x - initial.log.x, idle.pose().log.z - initial.log.z);
const result = {test:'Digital movement from reset. No strokes, mutations or teleportation.',
  physicsSHA256:crypto.createHash('sha256').update(fs.readFileSync(simPath)).digest('hex'),
  canonical, centerPush, cadenceRuns:rates, timingToleranceRuns:tolerances,
  idle:{seconds:60,completions:idle.pose().finishCount,logDisplacement:rounded(drift)}};
if (process.argv[2]) fs.writeFileSync(process.argv[2], JSON.stringify(result, null, 2) + '\n');
console.log(JSON.stringify({canonical,centerPush,idle:result.idle,successVariants:tolerances.length},null,2));
