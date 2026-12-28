const { test } = require('node:test')
const assert = require('node:assert/strict')
const { Battle, ground, distance, equipment, eyeHeight, rides } = require('../battle.js')
const Wire = require('../wire.js')
function field(ride = 0, rule = 0) {
  const b = new Battle({ size: 25, rule, level: 2 })
  const u = b.human(0, 0, ride)
  return { b, u }
}
function step(b, steps = 1, o = {}) {
  for (let i = 0; i < steps; i++) b.step(1 / 60, { 0: o })
}
test('crew range closes, one squad per soldier, valid after a slot is taken, squad telemetry', () => {
  const { b, u } = field()
  const second = b.human(2, 1, 0)
  b.action(u, 'squad')
  b.action(second, 'squad')
  const group = b.units.filter((v) => v.leader === 0)
  assert.equal(group.length, 4)
  assert.equal(new Set(group.map((v) => v.wing)).size, 4)
  assert.equal(b.units.filter((v) => v.leader === 2).length, 4)
  for (const v of group) assert.ok(!v.human && v.team === 0 && !v.ride)
  const escort = group[0]
  Object.assign(escort, { x: u.x, z: u.z + 28, think: 0, yaw: 0 })
  step(b, 80)
  assert.ok(distance(escort, u) < 25)
  const guest = field().b
  Wire.receive(guest, Wire.packet(b))
  assert.equal(guest.units[escort.id].leader, 0)
  b.human(escort.id, 0, 0)
  assert.equal(escort.leader, -1)
  b.action(u, 'squad')
  assert.equal(b.units.filter((v) => v.leader === 0).length, 0)
  b.disband(2)
  assert.ok(!b.units.some((v) => v.leader >= 0))
})
test('crouch changes eye height and stride and is reset on vehicle entry', () => {
  const { b, u } = field()
  const h = eyeHeight(u)
  b.action(u, 'duck')
  assert.ok(h - eyeHeight(u) > 0.4)
  step(b, 1, { f: 1 })
  assert.ok(u.move > 0 && u.move < rides[0].speed * 0.55)
  b.action(u, 'mount')
  assert.equal(u.ride, 1)
  assert.ok(!u.crouch)
  assert.equal(eyeHeight(u), rides[1].eye)
})
test('tank gun switches, shared cadence, overheating and recovery, repair interrupts', () => {
  const { b, u } = field(1)
  const main = equipment(u),
    ammo = u.ammo
  b.action(u, 'gun')
  assert.notEqual(main, equipment(u))
  const guest = field(1).b
  for (let i = 0; i < 185 && !u.overheat; i++) step(b, 1, { fire: true })
  assert.ok(u.overheat)
  assert.equal(u.ammo, ammo)
  Wire.receive(guest, Wire.packet(b))
  assert.ok(guest.units[0].overheat && guest.units[0].coax)
  step(b, 196)
  assert.ok(!u.overheat)
  b.action(u, 'gun')
  b.fire(u)
  assert.equal(u.ammo, ammo - 1)
  u.hp = 130
  b.action(u, 'repair')
  step(b, 25)
  assert.ok(u.repair && u.hp > 130)
  step(b, 1, { f: -1 })
  assert.ok(!u.repair)
  b.action(u, 'repair')
  step(b, 1, { fire: true })
  assert.ok(!u.repair)
  b.action(u, 'repair')
  u.shield = 0
  b.damage(u, 10, b.units[1])
  assert.ok(!u.repair)
})
test('breakthrough front is exclusive and synchronized, attack and defence victory conditions', () => {
  const { b, u } = field(0, 3)
  for (const v of b.units.slice(1)) {
    v.hp = 0
    v.respawn = 100
  }
  function deploy(i) {
    const p = b.points[i]
    Object.assign(u, { x: p.x, y: ground(p.x, p.z, b.opts.map), z: p.z })
  }
  deploy(3)
  step(b, 760)
  assert.equal(b.points[3].control, -1)
  b.scores[0] = 90
  deploy(2)
  step(b, 370)
  assert.equal(b.sector, 3)
  assert.ok(b.scores[0] > 90)
  const guest = field(0, 3).b
  Wire.receive(guest, Wire.packet(b))
  assert.equal(guest.sector, 3)
  deploy(3)
  step(b, 740)
  assert.equal(b.sector, 4)
  deploy(4)
  step(b, 740)
  assert.equal(b.winner, 0)
  const red = field(0, 3).b
  red.time = 900
  step(red)
  assert.equal(red.winner, 1)
  const exhausted = field(0, 3).b
  exhausted.scores[0] = 0
  step(exhausted)
  assert.equal(exhausted.winner, 1)
})

test('armor requires unspent points plus clearance, keeps total score, persists to the wire', () => {
  const { b, u } = field()
  b.action(u, 'armor')
  assert.equal(u.ride, 0)
  u.points = 250
  b.units[1].x = u.x
  b.units[1].z = u.z
  b.action(u, 'armor')
  assert.equal(u.spent, 0)
  for (const v of b.units.slice(1)) v.z = 402
  b.action(u, 'armor')
  assert.equal(u.ride, 1)
  assert.equal(u.points, 250)
  b.action(u, 'exit')
  b.action(u, 'armor')
  assert.equal(u.spent, 250)
  assert.equal(u.ride, 0)
  const clone = field().b
  Wire.receive(clone, Wire.packet(b))
  assert.equal(clone.units[0].spent, 250)
})
