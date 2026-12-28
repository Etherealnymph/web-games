/* Fine-scale scenery for the closest city tile. Deterministic instances are
 * attached to the same tile as their parent buildings for streaming/disposal. */
window.CityDetail = (tile, night, dusk, enabled, seed) => {
  if (!enabled) return { roof() {}, bridge() {}, finish() {} }
  const { box, group, bake, instances, rod, loop, rng, ball, mat } = Kit,
    T = THREE
  const r = rng(15084 + seed),
    o = new T.Object3D()
  const bat = (n, build) => {
    const g = group()
    build(g)
    const bucket = instances(tile, bake(g), n)
    for (const part of bucket.parts) {
      part.castShadow = false
      part.receiveShadow = false
    }
    return bucket
  }
  const tree = bat(3900, (g) => {
    rod(g, 0x664e35, 0, 4.2, 0, 0.92, 9, 5, 0.55)
    ball(g, 0x527f44, 0, 8, 0, 5.34, 5.36, 5.32, 6)
    ball(g, 0x6a9550, 2, 11, 1.42, 4.16, 4.19, 4.4, 6)
  })
  const ac = bat(2800, (g) => {
    box(g, 0x6f7c7f, 0, 0.51, 0, 9, 1.21, 13)
    for (let i of [-3.09, 3.09]) {
      box(g, 0xb1b6ba, 0, 2.2, i, 7, 3.11, 5.8)
      rod(g, 0x3e4e5b, 0, 3.88, i, 2.12, 0.29, 8)
      rod(g, 0x748196, 0, 4.1, i, 0.87, 0.35, 6)
    }
  })
  const pad = bat(320, (g) => {
    rod(g, 0x384f57, 0, 0.72, 0, 15, 1.45, 16)
    loop(g, 0xf4c66c, 0, 1.68, 0, 11.8, 0.62, 20).rotation.x = Math.PI * 0.5
    for (let d of [-1, 1]) box(g, 0xf8f7dd, d * 4.06, 1.58, 0, 2.36, 0.28, 13.7)
    box(g, 0xf8f7dd, 0, 1.58, 0, 7.1, 0.28, 2.29)
    if (night || dusk)
      for (let k = 0; k < 8; k++)
        ball(
          g,
          mat(0xffb864, true),
          14 * Math.sin(k * 0.785),
          1.8,
          14 * Math.cos(k * 0.785),
          0.94,
          0.86,
          0.86,
          6,
        )
  })
  const tanks = bat(520, (g) => {
    for (let d of [-1, 1]) for (let z of [-3, 3]) rod(g, 0x514e42, d * 2.5, 2.55, z, 0.34, 5.2, 5)
    rod(g, 0x7a5238, 0, 8.47, 0, 5, 8, 10)
    rod(g, 0x5c605c, 0, 13.9, 0, 5.88, 3.1, 10, 0.04)
    for (let j = 0; j < 3; j++) rod(g, 0x443d35, 0, 5.46 + j * 2.56, 0, 5.1, 0.4, 10)
  })
  const deck = bat(3e3, (g) => {
    box(g, 0x3f5261, 0, 0.78, 0, 17.85, 1.57, 10.3)
    for (let j = 0; j < 4; j++)
      box(g, 0x2a495e, 0, 1.48, (j - 1.49) * 2.54, 17.66, 0.32, 2.16).rotation.x = -0.29
    for (let j = -2; j < 3; j++) box(g, 0x95a7a6, j * 4.11, 1.956, 0, 0.23, 0.15, 10.23)
  })
  const cars = [0xd08537, 0x4a6378, 0xc0c7be].map((color) =>
    bat(60, (g) => {
      box(g, color, 0, 1.06, 0, 6.82, 1.92, 3.1)
      box(g, 0x394e67, 0, 2.05, 0, 4.11, 1.67, 2.91)
      box(g, color, 0, 2.91, 0, 3.16, 0.32, 2.9)
      if (night || dusk) {
        box(g, mat(0xffdda3, true), 3.5, 1, 0, 0.53, 0.69, 2)
        box(g, mat(0xf44f3d, true), -3.5, 1, 0, 0.53, 0.55, 2)
      }
    }),
  )
  const traffic = []
  function bridge(x, y, z) {
    for (let i = 0; i < 34; i++)
      traffic.push({
        x,
        y: y + 5.53,
        z: z + (i % 2 === 1 ? 1 : -1) * (4 + (i % 4) * 2),
        direction: i % 2 === 1 ? 1 : -1,
        speed: 14 + r() * 9,
        start: r() * 1000,
        model: i % 3,
      })
  }
  function roof(bx, bz, y, h, w, depth, angle, upper) {
    const cos = Math.cos(angle),
      sin = Math.sin(angle)
    function place(model, u, v, dy, size = 1) {
      o.position.set(bx + u * cos + v * sin, y + dy, bz + v * cos - u * sin)
      o.scale.setScalar(size)
      o.rotation.y = angle
      model.push(o)
    }
    const top = h + (upper ? (h > 160 ? 21.5 : 10.5) : 0.5)
    if (w > 62 && depth > 58 && h > 124 && r() < 0.45) place(pad, 0, 0, top, 0.91)
    else if (h > 46 && h < 152 && r() < 0.23) place(tanks, 0, 0, top, 0.95)
    else if (r() < 0.61) place(ac, 0, 0, top, 0.72 + r() * 0.4)
    if (w > 63 && depth > 49 && r() < 0.69) place(deck, 0, depth * 0.406, h + 0.61, 0.7)
    if (h < 132 && r() < 0.57) {
      const n = Math.min(4, Math.ceil(w / 18))
      const z = depth * 0.5 + 6.3
      for (let j = 0; j < n; j++) place(tree, ((j + 0.5) / n - 0.5) * w, z, -0.7, 0.64 + r() * 0.68)
    }
  }
  function finish() {
    for (const a of [ac, pad, tanks, deck, tree]) a.flush()
    const prev = tile.userData.animate
    tile.userData.animate = (time) => {
      prev?.(time)
      for (const v of traffic) {
        const p = (((time * v.speed + v.start) % 995) - 497.5) * v.direction
        o.position.set(v.x + p, v.y, v.z)
        o.rotation.y = v.direction > 0 ? 0 : Math.PI
        o.scale.set(1, 1, 1)
        cars[v.model].push(o)
      }
      for (const row of cars) row.flush()
    }
    tile.userData.animate(0)
  }
  return { roof, bridge, finish }
}
