/* Original procedural landmarks. The silhouettes and neighborhoods are
   stylized game geometry, not surveyed buildings or navigation data. */
window.Metro = (tile, area, terrain, buildings, night, dusk, labels = []) => {
  const { group, mat, box, loop, rod, ball, bake, mesh, rng, vec } = Kit,
    T = THREE
  const code = area.hub.code
  const { x, z } = area.center
  const bright = night || dusk
  const glass = 0x487796,
    lightGlass = 0x8aafc2,
    silver = 0xd0d7d8,
    stone = 0xaba598
  const windows = mat(bright ? 0xffca75 : 0xabc8db, bright),
    ribbon = mat(bright ? 0x48d8ff : 0x97b4c6, bright)
  const roofs = mat(bright ? 0xff483d : 0xd05643, true)
  const clusters = []
  const base = (dx, dz, w, height, name) => {
    const bx = x + dx,
      bz = z + dz,
      y = Math.max(0, terrain.height(bx, bz))
    if (name) labels.push({ x: bx, z: bz, y: y + height, name })
    clusters.push({ x: bx, z: bz, w })
    buildings.push({ x: bx, z: bz, w, y: y + height })
    return group(tile, bx, y, bz)
  }
  const beam = (p, color, ax, ay, az, bx, by, bz, w) => {
    const d = vec(bx - ax, by - ay, bz - az)
    const m = box(p, color, (ax + bx) / 2, (ay + by) / 2, (az + bz) / 2, w, d.length(), w)
    m.quaternion.setFromUnitVectors(vec(0, 1, 0), d.normalize())
  }
  // Layered glass facades taper around a concrete core.
  function twist(dx, dz, h, tint, name) {
    const p = base(dx, dz, 80, h, name)
    for (let k = 0; k < 26; k++) {
      const a = group(p, 0, (h * (k + 0.5)) / 26, 0)
      a.rotation.y = k * 0.068
      const width = 115 - k * 2.07
      box(a, tint, 0, 0, 0, width, h / 25.1, width)
      box(a, k % 4 ? ribbon : silver, 0, -h / 57, 0, width + 1.7, 2.21, width + 1.7)
      for (const d of [-1, 1]) box(a, silver, d * width * 0.5, 0, -width * 0.42, 3, h / 25, 3)
    }
    rod(p, roofs, 0, h + 3, 0, 3, 5)
    bake(p)
  }
  function steps(dx, dz, h, n, antenna = 0, name) {
    const p = base(dx, dz, 70, h + antenna, name)
    for (let k = 0; k < n; k++) {
      const w = 111 - (k * 63) / n,
        l = h / n
      box(p, k % 2 ? lightGlass : glass, 0, (k + 0.5) * l, 0, w, l, w * 0.89)
      for (let j = 0; j < 6; j++)
        box(p, j ? 0x7692a4 : windows, 0, k * l + (j * l) / 6, 0, w + 3, 2, w * 0.89 + 3)
      for (const d of [-1, 1])
        for (const e of [-1, 1]) box(p, silver, w * 0.46 * d, (k + 0.5) * l, w * 0.4 * e, 4, l, 4)
    }
    if (antenna) {
      rod(p, silver, 0, h + antenna * 0.46, 0, 12, antenna * 1.14, 8, 0.095)
      ball(p, roofs, 0, h + antenna, 0, 2.5)
    }
    bake(p)
  }
  function iron(dx, dz, h, red) {
    const p = base(dx, dz, 70, h, red ? '东京塔' : '埃菲尔铁塔'),
      ys = [0, 0.18, 0.38, 0.71, 0.94],
      wide = [67, 43, 19, 9, 4]
    for (let i = 0; i < 4; i++) {
      const a = ys[i] * h,
        b = ys[i + 1] * h,
        wa = wide[i],
        wb = wide[i + 1]
      const color = red ? (i % 2 ? silver : 0xe44c38) : 0x815a43
      for (let d of [-1, 1])
        for (let e of [-1, 1]) {
          beam(p, color, wa * d, a, wa * e, wb * d, b, wb * e, i < 2 ? 10 : 6)
          for (let n = 0; n < 5; n++) {
            const k = n / 5,
              k2 = (n + 1) / 5,
              s = n % 2 ? 1 : -1
            const ar = wa + (wb - wa) * k,
              br = wa + (wb - wa) * k2
            beam(
              p,
              color,
              ar * d,
              a + (b - a) * k,
              ar * e * s,
              br * d,
              a + (b - a) * k2,
              -br * e * s,
              2.4,
            )
            beam(
              p,
              color,
              ar * e * s,
              a + (b - a) * k,
              ar * d,
              -br * e * s,
              a + (b - a) * k2,
              br * d,
              2.4,
            )
          }
        }
      box(p, color, 0, b, 0, wb * 2.69, 7, wb * 2.69)
      box(p, windows, 0, b + 3, 0, wb * 2.76, 2.5, wb * 2.76)
    }
    rod(p, silver, 0, h * 0.975, 0, 3, h * 0.074, 8, 0.41)
    ball(p, roofs, 0, h, 0, 2.9)
    bake(p)
  }
  function wheel(dx, dz) {
    const p = base(dx, dz, 98, 190, '伦敦眼')
    const ring = group(p, 0, 105, 0)
    ring.rotation.y = -0.32
    for (let i = 0; i < 24; i++) {
      const a = (i * Math.PI) / 12
      rod(ring, silver, Math.sin(a) * 41, Math.cos(a) * 41, 0, 0.71, 82, 4).rotation.z = -a
      ball(ring, i % 3 ? windows : ribbon, Math.sin(a) * 83, Math.cos(a) * 83, 0, 4)
    }
    for (const d of [-1, 1]) {
      loop(ring, ribbon, 0, 0, 5 * d, 83, 2, 48)
      beam(p, silver, 48 * d, 0, 15, 0, 105, 0, 5)
    }
    bake(p)
  }
  if (['SHA', 'PVG'].includes(code)) {
    twist(455, -120, 628, glass, '上海中心')
    steps(224, -230, 361, 11, 62, '金茂大厦')
    const p = base(612, 68, 63, 491, '环球金融中心')
    box(p, 0x436c8c, 0, 177, 0, 105, 354, 74)
    for (let d of [-1, 1]) beam(p, silver, 54 * d, 0, 39, 33 * d, 472, 39, 6)
    for (let d of [-1, 1]) box(p, glass, d * 33, 407, 0, 23, 131, 74)
    box(p, glass, 0, 476, 0, 94, 23, 75)
    box(p, ribbon, 0, 488, 0, 96, 4, 78)
    bake(p)
  } else if (['JFK', 'LGA', 'EWR'].includes(code)) {
    steps(792, 847, 367, 9, 82, '帝国大厦')
    steps(1180, -630, 397, 6, 30, '范德堡一号')
    twist(-688, 1310, 334, 0x5d8ea3, '哈德逊广场')
    const steel = base(1638, -598, 61, 320, '克莱斯勒大厦')
    box(steel, 0xc4c6bf, 0, 123, 0, 79, 246, 79)
    for (let i = 0; i < 32; i++) {
      box(steel, i % 4 ? glass : lightGlass, 0, 8 + i * 7.46, 0, 79.5, 4.7, 79.5)
    }
    for (let j = 0; j < 4; j++) {
      const face = group(steel)
      face.rotation.y = (j * Math.PI) / 2
      for (let k = -3; k <= 3; k++) box(face, silver, k * 10.8, 123, -40.2, 2.69, 245, 1.3)
      for (let i = 0; i < 7; i++) {
        const width = 42 - i * 4.6
        const arch = group(face, 0, 236 + i * 9.5, -39 + i * 4.76)
        arch.scale.y = 1.3
        ball(arch, i % 2 ? silver : lightGlass, 0, 0, 0, width, width * 0.6, 5, 20)
        for (let n = -2; n <= 2; n++)
          rod(
            arch,
            glass,
            n * width * 0.28,
            width * (0.39 - 0.055 * n * n),
            -4,
            width * 0.092,
            width * 0.244,
            3,
            0.04,
          )
      }
    }
    rod(steel, silver, 0, 300, 0, 10, 39, 10, 0.03)
    ball(steel, roofs, 0, 321, 0, 2.5)
    bake(steel)
    const port = base(-1752, 2370, 88, 541, '世贸中心一号楼')
    box(port, 0x547184, 0, 39, 0, 130, 78, 130)
    for (let i = 0; i < 44; i++) {
      const a = group(port, 0, 80 + i * 7.48, 0),
        w = 121 - i * 0.88
      a.rotation.y = i * 0.0168
      box(a, i % 2 ? glass : 0x4f819e, 0, 0, 0, w, 7.61, w)
      for (let d of [-1, 1])
        for (let e of [-1, 1]) box(a, silver, d * w * 0.49, 0, e * w * 0.49, 4, 8.1, 4)
      box(a, 0xa7c2c8, 0, 3.62, 0, w + 1.5, 0.61, w + 1.5)
    }
    for (let i = 0; i < 3; i++) rod(port, lightGlass, 0, 407 + i * 5, 0, 31, 2, 24)
    rod(port, silver, 0, 472, 0, 7, 137, 9, 0.11)
    for (let d of [-1, 1])
      for (let e of [-1, 1]) beam(port, silver, 30 * d, 410, 30 * e, 0, 460, 0, 1.25)
    ball(port, roofs, 0, 540, 0, 2.5)
    bake(port)
  } else if (code === 'HND' || code === 'NRT') {
    iron(570, 445, 329, true)
    steps(258, -960, 270, 7, 65, '麻布台之丘')
  } else if (code === 'CDG' || code === 'ORY') iron(271, 820, 325, false)
  else if (['LHR', 'LGW'].includes(code)) {
    wheel(-280, 560)
    twist(818, -331, 310, lightGlass, '碎片大厦')
  } else if (code === 'DXB') {
    steps(337, 380, 404, 12, 50)
    twist(-244, 280, 377, lightGlass)
  } else if (code === 'SYD') {
    const p = base(285, 616, 133, 117, '悉尼歌剧院')
    box(p, 0xb9996a, 0, 5, 0, 257, 15, 183)
    for (let k = 0; k < 3; k++)
      for (let d of [-1, 1]) {
        const sail = ball(p, 0xe9eceb, 74 * k - 67, 43, d * 31, 31, 63, 26, 14)
        sail.rotation.z = -0.54
        sail.rotation.x = 0.34 * d
      }
    bake(p)
  } else if (code === 'CTU' || code === 'TFU') {
    const p = base(1314, -619, 70, 339, '天府熊猫塔')
    rod(p, stone, 0, 130, 0, 16, 270, 14, 0.51)
    rod(p, glass, 0, 218, 0, 37, 32, 24, 0.79)
    for (let k = 0; k < 4; k++)
      rod(p, k % 2 ? lightGlass : silver, 0, 201 + k * 11, 0, 40 - k * 1.58, 4, 24)
    rod(p, 0xbf5643, 0, 282, 0, 11, 110, 12, 0.19)
    for (let k = 0; k < 5; k++) rod(p, ribbon, 0, 247 + k * 19, 0, 13 - 2.19 * k, 4)
    bake(p)
    twist(-2233, 1135, 326, glass, '成都天府国际金融中心')
  } else if (['SIN', 'HKG', 'CAN', 'SZX', 'ICN', 'KUL', 'TPE'].includes(code)) {
    twist(635, 171, 446, lightGlass)
    steps(-230, 417, 391, 8, 69)
  }
  return clusters
}
