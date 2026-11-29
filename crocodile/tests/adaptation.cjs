#!/usr/bin/env node
'use strict';

// Drive the production frame policy with synthetic display callback timestamps.
// Usage: node tests/adaptation.cjs [output.json]
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const source = fs.readFileSync(path.join(__dirname, '../src/performance.js'), 'utf8');
const FrameDirector = vm.runInNewContext(source + '\nFrameDirector');

function harness() {
  const director = new FrameDirector();
  let tick = 0;
  function feed(hz, seconds) {
    const start = tick / 60;
    const draws = [];
    const callbackCount = hz * seconds;
    assert(Number.isInteger(callbackCount));
    for (let i = 0; i < callbackCount; i++) {
      tick += 60 / hz;
      const ms = tick * (1000 / 60);
      if (director.shouldDraw(ms)) {
        draws.push({ms, profile: director.active.name, probing: director.probing});
        director.sample(ms);
      }
    }
    return {start, end: tick / 60, callbackCount, draws};
  }
  return {director, feed};
}

function cadence(draws) {
  assert(draws.length > 30, 'expected at least a second of evidence');
  const elapsed = (draws.at(-1).ms - draws[0].ms) / 1000;
  const intervals = draws.slice(1).map((d, i) => d.ms - draws[i].ms).sort((a, b) => a - b);
  return {
    intervals: intervals.length,
    seconds: +elapsed.toFixed(3),
    fps: +(intervals.length / elapsed).toFixed(3),
    p95Ms: +intervals[Math.ceil(.95 * intervals.length) - 1].toFixed(3)
  };
}

const main = harness();
const warm = main.feed(60, 12);
assert.equal(main.director.active.name, 'Balanced');
assert.equal(main.director.changes.length, 0);
assert.equal(warm.draws.length, warm.callbackCount);

const load = main.feed(30, 66);
const drops = Array.from(main.director.changes);
assert.deepEqual(drops.map(c => c.profile), ['Soft light', 'Light', 'Steady 30']);
assert(drops[0].atSeconds - load.start >= 2, 'sustained slow windows required');
for (let i = 1; i < drops.length; i++) {
  assert(drops[i].atSeconds - drops[i-1].atSeconds >= 4.79, 'downward cooldown');
}
const underLoad = cadence(load.draws.filter(d => d.profile === 'Steady 30'));
assert.equal(underLoad.fps, 30);

const recovery = main.feed(60, 135);
const climbs = Array.from(main.director.changes).slice(drops.length);
assert.deepEqual(climbs.map(c => c.profile), ['Light', 'Soft light', 'Balanced']);
assert.equal(climbs[0].reason, '60 Hz recovery probe passed');
for (let i = 1; i < climbs.length; i++) {
  assert(climbs[i].atSeconds - climbs[i-1].atSeconds >= 14, 'upward cooldown');
}
// This interval proves the fallback actively suppresses alternate 60 Hz callbacks.
// The controller temporarily opens the gate during its recovery probe.
const throughProbe = recovery.draws.findIndex(d => d.probing || d.profile !== 'Steady 30');
assert(throughProbe > 0, 'recovery must begin with a paced interval');
const beforeProbe = cadence(recovery.draws.slice(0, throughProbe));
assert.equal(beforeProbe.fps, 30);
assert.equal(main.director.active.name, 'Balanced');
const recovered = cadence(recovery.draws.filter(d => d.profile === 'Balanced'));
assert.equal(recovered.fps, 60);

// A short miss near a window boundary must not trigger a profile switch.
const transient = harness();
transient.feed(60, 5);
transient.feed(30, 1);
transient.feed(60, 12);
assert.equal(transient.director.changes.length, 0);

const report = {
  evidence: 'Synthetic frame-policy test using the production FrameDirector',
  timingSource: 'Injected nominal callback timestamps. No CPU, GPU or display benchmark.',
  phases: [warm, load, recovery].map(({start, end, callbackCount}, i) => ({
    nominalHz: [60,30,60][i], startSeconds: start, durationSeconds: end-start, callbacks: callbackCount
  })),
  initialStable: cadence(warm.draws),
  transitions: Array.from(main.director.changes),
  steady30With30HzCallbacks: underLoad,
  steady30With60HzCallbacksBeforeProbe: beforeProbe,
  finalBalanced: recovered,
  transientCheck: {slowHz:30, durationSeconds:1, changes:transient.director.changes.length}
};
const json = JSON.stringify(report, null, 2) + '\n';
if (process.argv[2]) {
  const out = path.resolve(process.argv[2]);
  fs.mkdirSync(path.dirname(out), {recursive:true});
  fs.writeFileSync(out, json);
}
process.stdout.write(json);
