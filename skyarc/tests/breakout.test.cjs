const test = require('node:test')
const assert = require('node:assert/strict')
global.window = global
require('../assets/airports.js')
const A = require('../flight.js')
const flat = () => 0
function mission(task = 7) {
  const from = A.hubs.findIndex((h) => h.code === 'JFK')
  const to = A.hubs.findIndex((h) => h.code === 'LGA')
  const s = new A.Flight({ from, to, plane: 2, start: 1, task, weather: 1 })
  s.tick(0.02, {}, flat)
  return s
}
test('three patrols use actual sensor angles and tarmac height, no free pass via E', () => {
  const s = mission()
  assert.equal(s.enemies.length, 3)
  assert.ok(s.enemies.every((v) => A.exercises.sensor(s, v).sees))
  s.enemies[0].angle += Math.PI
  assert.ok(!A.exercises.sensor(s, s.enemies[0]).sees)
  s.command('KeyE', flat)
  assert.ok(s.exercise.intercept && s.enemies.length === 3)
  s.command('KeyX', flat)
  assert.ok(!s.enemies.some((v) => A.exercises.sensor(s, v).sees))
  s.exercise.evade = 3.6
  for (let j = 0; j < 32; j++) s.tick(0.1, {}, flat)
  assert.ok(s.exercise.search)
  s.tick(0.1, { fire: true }, flat)
  assert.ok(!s.exercise.search && s.exercise.unseen === 0)
})
test('escape wins only after the full search interval, lingering in a circle can time out', () => {
  const s = mission()
  for (let i = 0; i < 750 && !s.done; i++) {
    if (i % 80 === 13) s.command('KeyX', flat)
    s.tick(0.1, { power: 1, boost: true }, flat)
  }
  assert.ok(s.winner && s.exercise.unseen >= 21)
  const f = mission()
  for (let i = 0; i < 1420 && !f.done; i++) {
    if (i % 80 === 13) f.command('KeyX', flat)
    f.tick(0.1, { power: 1, boost: true, yaw: 1 }, flat)
  }
  assert.ok(f.done && !f.winner)
  assert.match(f.reason, /超时/)
})
test('landmark flyover leaves both the airport and pilot control intact', () => {
  const s = mission(0),
    dest = s.target
  s.beacon = { ...A.move(s, 0.04, 3720), alt: 963, name: '地标' }
  s.toggleAP()
  for (let i = 0; i < 280 && s.beacon; i++) s.tick(0.1, {}, flat)
  assert.ok(!s.auto && !s.beacon && !s.done)
  assert.equal(dest, s.target)
  assert.match(s.note, /飞越/)
})
