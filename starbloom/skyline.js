// Generated from SkyArc kit.js, metro.js and aircraft.js by tools/globe.cjs.
(()=>{const T=SB.T;const Kit=(()=>{
  const rng = (seed) => () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const vec = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
  const add = (parent, node, x = 0, y = 0, z = 0) => {
    parent?.add(node)
    node.position.set(x, y, z)
    return node
  }
  const group = (parent, ...pos) => add(parent, new T.Group(), ...pos)
  const materials = new Map(),
    geo = new Map()
  function mat(color, basic = false) {
    if (color?.isMaterial) return color
    const key = color + '-' + basic
    if (!materials.has(key))
      materials.set(key, new (basic ? T.MeshBasicMaterial : T.MeshStandardMaterial)({ color }))
    return materials.get(key)
  }
  function mesh(p, geom, c, ...pos) {
    return add(p, new T.Mesh(geom, mat(c)), ...pos)
  }
  function cached(key, fn) {
    if (!geo.has(key)) geo.set(key, fn())
    return geo.get(key)
  }
  function unit(p, k, fn, c, x, y, z, w, h, d) {
    const m = mesh(p, cached(k, fn), c, x, y, z)
    m.scale.set(w, h, d)
    return m
  }
  const box = (p, c, x, y, z, w, h, d) => unit(p, 'box', () => new T.BoxGeometry(), c, x, y, z, w, h, d)
  const ball = (p, c, x, y, z, w, h = w, d = w, n = 12) =>
    unit(p, 'ball' + n, () => new T.SphereGeometry(1, n, Math.max(4, n >> 1)), c, x, y, z, w, h, d)
  const rod = (p, c, x, y, z, r, h, n = 12, top = 1) =>
    unit(p, 'rod' + n + '-' + top, () => new T.CylinderGeometry(top, 1, 1, n), c, x, y, z, r, h, r)
  const loop = (p, c, x, y, z, r, w, n = 48) =>
    unit(p, 'ring' + n + '-' + w / r, () => new T.TorusGeometry(1, w / r, 6, n), c, x, y, z, r, r, r)
  function stroke(p, c, pts, alpha = 1) {
    return add(
      p,
      new T.Line(
        new T.BufferGeometry().setFromPoints(pts),
        new T.LineBasicMaterial({ color: c, transparent: alpha < 1, opacity: alpha }),
      ),
    )
  }
  // Bake opaque primitives into one vertex-coloured mesh, with a separate emissive batch.
  function bake(p) {
    const batches = new Map(),
      matrix = new T.Matrix4(),
      normal = new T.Matrix3(),
      v = vec()
    p.updateWorldMatrix(true, true)
    const inverse = p.matrixWorld.clone().invert()
    p.traverse((m) => {
      if (!m.isMesh) return
      const key = !!m.material.isMeshBasicMaterial
      if (!batches.has(key)) batches.set(key, { pos: [], norm: [], col: [], idx: [] })
      const { pos, norm, col, idx } = batches.get(key),
        { attributes: a, index } = m.geometry,
        c = m.material.color
      matrix.multiplyMatrices(inverse, m.matrixWorld)
      normal.getNormalMatrix(matrix)
      const offset = pos.length / 3
      for (let i = 0; i < a.position.count; i++) {
        v.fromBufferAttribute(a.position, i).applyMatrix4(matrix)
        pos.push(v.x, v.y, v.z)
        v.fromBufferAttribute(a.normal, i).applyNormalMatrix(normal)
        norm.push(v.x, v.y, v.z)
        col.push(c.r, c.g, c.b)
      }
      for (let i = 0; i < (index?.count || a.position.count); i++)
        idx.push(offset + (index ? index.getX(i) : i))
    })
    p.clear()
    batches.forEach(({ pos, norm, col, idx }, basic) => {
      const g = new T.BufferGeometry()
      for (const [key, data] of [
        ['position', pos],
        ['normal', norm],
        ['color', col],
      ])
        g.setAttribute(key, new T.Float32BufferAttribute(data, 3))
      g.setIndex(idx)
      const m = mesh(
        p,
        g,
        new (basic ? T.MeshBasicMaterial : T.MeshStandardMaterial)({ vertexColors: true }),
      )
      m.castShadow = m.receiveShadow = !basic
    })
    return p
  }

  return {group,mat,box,loop,rod,ball,bake,mesh,rng,vec};})();
/* Original procedural landmarks. The silhouettes and neighborhoods are
   stylized game geometry, not surveyed buildings or navigation data. */
SB.metro = (tile, area, terrain, buildings, night, dusk, labels = []) => {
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
  if (area.tower) {
    const p = base(0, 0, 180, code === 'KUL' ? 452 : 828);
    area.tower(p, Kit, beam, windows, ribbon, roofs);
    return clusters;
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
      ys = area.iron ? [0, 57/h, 115/h, 276/h, 302/h] : [0, 0.18, 0.38, 0.71, 0.94],
      wide = area.iron ? [53.5, 30, 16, 5, 4] : [67, 43, 19, 9, 4]
    for (let i = 0; i < 4; i++) {
      const a = ys[i] * h,
        b = ys[i + 1] * h,
        wa = wide[i],
        wb = wide[i + 1]
      if (area.iron) { area.iron(p, Kit, beam, windows, i, a, b, wa, wb); continue }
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
    if (area.wheel) return area.wheel(p, Kit, beam, windows, ribbon, silver)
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
  } else if (code === 'CDG' || code === 'ORY') iron(271, 820, area.iron ? 327 : 325, false)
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

const Air={fleet:[{"name":"海燕 21","type":"双发公务机","max":246,"rotate":56,"roll":1.58,"pitch":0.56,"acc":8,"span":17,"paint":14959154,"hp":115},{"name":"林隼 7","type":"轻型螺旋桨机","max":119,"rotate":34,"roll":1.28,"pitch":0.76,"acc":6,"span":12,"paint":16758314,"hp":96},{"name":"银梭 39","type":"三角翼拦截机","max":482,"rotate":78,"roll":2.76,"pitch":0.98,"acc":16,"span":13,"paint":3259866,"hp":140},{"name":"鲸落 880","type":"远程宽体客机","max":286,"rotate":74,"roll":0.9,"pitch":0.39,"acc":6.8,"span":50,"paint":3365071,"hp":160}]};
SB.aircraft = (index, drone = false) => {
  const T = THREE,
    { mesh, mat, box, ball, rod, loop, bake, group } = Kit
  const root = group(),
    p = group(root),
    gear = group(root),
    blades = group(root),
    engines = group(root)
  const plane = Air.fleet[index],
    red = drone ? 0xff4a45 : plane.paint,
    white = drone ? 0x484865 : index === 2 ? 0x758399 : 0xf4f6f8,
    black = 0x182734,
    silver = 0x8795a3
  function foil(parent, outline, color, y, h) {
    const shape = new T.Shape()
    outline.forEach(([x, z], i) => (i ? shape.lineTo(x, -z) : shape.moveTo(x, -z)))
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, {
      depth: h,
      bevelEnabled: true,
      bevelSize: 0.043,
      bevelThickness: 0.04,
      bevelSegments: 2,
    })
    const m = mesh(parent, g, color, 0, y, 0)
    m.rotation.x = -Math.PI / 2
    return m
  }
  function tail(x, z, y, color, h = 1, parent = p) {
    const shape = new T.Shape()
    shape.moveTo(0, 0.02)
    shape.lineTo(2.61, 3.13 * h)
    shape.lineTo(3.6, 3.13 * h)
    shape.lineTo(3.21, 0)
    shape.closePath()
    const m = mesh(
      parent,
      new T.ExtrudeGeometry(shape, {
        depth: 0.13,
        bevelThickness: 0.04,
        bevelSize: 0.08,
        bevelSegments: 2,
      }),
      color,
      x + 0.065,
      y,
      z,
    )
    m.rotation.y = -Math.PI / 2
    return m
  }
  const jet = index === 2,
    prop = index === 1,
    heavy = index === 3
  const length = jet ? 9 : prop ? 4.9 : heavy ? 9.52 : 7.9,
    wide = jet ? 0.95 : prop ? 0.87 : heavy ? 1.276 : 1.02
  // Small paint panels are baked into the same vertex-colour batch as the wing.
  // Keep a physical gap between each layer at grazing angles.
  const slate = drone ? 0x25273d : 0x344860,
    edge = drone ? 0xb96f69 : 0x9aafbf
  const marks = (dir, points, color, y, parent = p) => {
    const verts = points.map(([x, z]) => new T.Vector2(dir * x, -z))
    const shape = new T.Shape(verts)
    const panel = mesh(parent, new T.ShapeGeometry(shape), color, 0, y, 0)
    panel.rotation.x = -Math.PI / 2
    return panel
  }
  const moving = [],
    guns = [],
    nozzles = []
  function elevator(dir, radius, pivotZ, y, sweep, width, colour) {
    const hinge = group(root, dir * radius, y, pivotZ)
    hinge.rotation.y = -dir * Math.atan(sweep)
    foil(
      hinge,
      [
        [0, -0.04],
        [dir * width, -0.04],
        [dir * width, 0.28],
        [0, 0.43],
      ],
      colour,
      -0.046,
      0.092,
    )
    // The bearing is recessed so that the gap stays visible at full deflection.
    box(hinge, slate, dir * (width / 2), 0, -0.011, width + 0.078, 0.108, 0.079)
    if (jet)
      marks(
        dir,
        [
          [width - 0.57, 0.014],
          [width, 0.014],
          [width, 0.27],
          [width - 0.28, 0.305],
        ],
        red,
        0.096,
        hinge,
      )
    bake(hinge)
    moving.push({ dir, hinge })
  }
  function jetDetail(d) {
    const mark = (vertices, c, y = 0.177) => marks(d, vertices, c, y)
    mark(
      [
        [1.81, -3.39],
        [7.05, 2.91],
        [6.45, 2.88],
        [1.81, -2.5],
      ],
      slate,
    )
    mark(
      [
        [1.82, -2.28],
        [6.4, 3.06],
        [5.1, 2.93],
        [1.82, 0.16],
      ],
      edge,
    )
    mark(
      [
        [1.84, -1.83],
        [5.55, 2.57],
        [5.13, 2.49],
        [1.84, -0.98],
      ],
      white,
      0.203,
    )
    mark(
      [
        [1.83, 1.17],
        [3.23, 1.96],
        [5.74, 2.41],
        [6.45, 3.44],
        [1.83, 3.015],
      ],
      drone ? 0x383a52 : 0x53657a,
      0.193,
    )
    mark(
      [
        [1.87, 2.47],
        [6.23, 2.91],
        [6.36, 3.02],
        [1.87, 2.575],
      ],
      slate,
      0.207,
    )
    mark(
      [
        [5.13, 1.17],
        [5.42, 1.52],
        [5.73, 3.41],
        [5.42, 3.365],
      ],
      red,
      0.221,
    )
    mark(
      [
        [4.82, 0.85],
        [4.96, 1.02],
        [5.248, 3.37],
        [5.12, 3.36],
      ],
      slate,
      0.218,
    )
    mark(
      [
        [2.09, -1.02],
        [2.38, -0.71],
        [2.59, 2.13],
        [2.35, 1.95],
      ],
      slate,
      0.186,
    )
    for (let j = 0; j < 5; j++) {
      box(p, slate, 1.33 * d, 0.632, -1.65 + j * 0.24, 0.64, 0.049, 0.1).rotation.y = d * -0.15
    }
    // Wingtip rail and cap lights. The training rounds sit below the leading edge.
    rod(p, slate, d * 7.11, 0.07, 2.72, 0.091, 2.73, 8).rotation.x = 1.57
    rod(p, red, d * 7.11, 0.07, 1.29, 0.092, 0.36, 8, 0).rotation.x = -1.57
    ball(p, mat(d > 0 ? 0x60ffd2 : 0xff4d48, true), d * 7.12, 0.07, 4.04, 0.105, 0.097, 0.14, 8)
    if (!drone) {
      box(p, slate, d * 4.18, -0.275, 1.76, 0.17, 0.51, 1.75)
      rod(p, 0xd3dce5, d * 4.18, -0.58, 0.87, 0.141, 3.53, 12).rotation.x = 1.57
      rod(p, slate, d * 4.18, -0.58, -1.176, 0.142, 0.58, 12, 0).rotation.x = -1.57
      rod(p, red, d * 4.18, -0.58, -0.59, 0.154, 0.141, 12).rotation.x = 1.57
      box(p, edge, d * 4.18, -0.58, 2.31, 0.7, 0.055, 0.45)
      box(p, edge, d * 4.18, -0.58, 2.31, 0.055, 0.7, 0.45)
    }
    const fin = group(p, d * 1.21, 0.54, 3.26)
    fin.rotation.z = -d * 0.255
    tail(0, 0, 0, white, 0.98, fin)
    // Two-tone fin, painted both sides and capped at the top.
    box(fin, slate, 0, 2.46, 2.813, 0.242, 0.292, 1.5)
    box(fin, red, 0, 2.913, 3.038, 0.244, 0.362, 1.153)
    box(fin, edge, 0, 1.745, 2.79, 0.235, 0.21, 0.79).rotation.x = -0.64
    mark(
      [
        [1.83, 5.18],
        [4.43, 6.7],
        [4.58, 7.58],
        [3.86, 7.45],
      ],
      slate,
      0.267,
    )
    mark(
      [
        [3.55, 6.09],
        [3.9, 6.32],
        [4.16, 7.52],
        [3.795, 7.44],
      ],
      red,
      0.287,
    )
    if (!drone) elevator(d, 1.85, 7.269, 0.12, 0.147, 2.775, edge)
  }
  function actuator(d) {
    const mount = group(
      root,
      d * (jet ? 3.1 : 3.24),
      jet ? -0.172 : prop ? 0.43 : -0.442,
      jet ? -2.7 : prop ? -1.85 : heavy ? -0.51 : -0.93,
    )
    const fire = mat(0xffb444, true),
      core = mat(0xffffcd, true)
    rod(mount, fire, 0, 0, -0.81, 0.285, 2.5, 7, 0.021).rotation.x = -1.57
    ball(mount, core, 0, 0, -0.33, 0.337, 0.239, 0.51, 7)
    bake(mount)
    mount.visible = false
    guns.push({ d, mount })
    if (jet) {
      rod(p, black, d * 3.1, -0.17, -1.14, 0.122, 3.13, 10).rotation.x = 1.57
      rod(p, edge, d * 3.1, -0.17, -0.657, 0.186, 1.86, 10).rotation.x = 1.57
    }
  }
  function turbine(x, y, z, r) {
    const g = group(engines, x, y, z)
    if (jet) {
      for (let j = 0; j < 16; j++) {
        const a = (j * Math.PI) / 8
        box(
          p,
          j % 2 ? 0x465668 : 0x334254,
          x + r * 0.76 * Math.cos(a),
          y + r * 0.76 * Math.sin(a),
          z - 0.04,
          r * 0.135,
          r * 0.277,
          0.46,
        ).rotation.z = a
      }
      loop(p, slate, x, y, z + 0.178, r * 0.716, 0.056, 24)
      loop(p, mat(drone ? 0xffb068 : 0xffba76, true), x, y, z + 0.19, r * 0.535, 0.061, 24)
      rod(g, mat(0x8ecfff, true), 0, 0, 1.62, r * 0.62, 3.24, 16, 0).rotation.x = 1.57
      ball(g, mat(0xfff0b7, true), 0, 0, 0.41, r * 0.614, r * 0.614, 1.15)
      ball(g, mat(0xffffff, true), 0, 0, 0.23, r * 0.424, r * 0.424, 1.78)
    } else {
      ball(g, mat(0xffb865, true), 0, 0, 0.07, r * 0.462, r * 0.462, 0.28)
    }
    bake(g)
    nozzles.push(g)
  }
  // Animate independent control surfaces. All static detail stays batched.
  let deflection = 0,
    elevatorAngle = 0,
    jetPower = 1
  function update(dt, keys, s, calm) {
    const a = 1 - Math.exp(-dt * 14)
    deflection += ((keys.roll || 0) * 0.48 - deflection) * a
    elevatorAngle += ((keys.pitch || 0) * 0.51 - elevatorAngle) * a
    for (const { dir, hinge } of moving)
      hinge.rotation.x = Math.min(0.75, Math.max(-0.75, -elevatorAngle - dir * deflection))
    for (const { d, mount } of guns) {
      mount.visible = !calm && s.cooldown > 0.038 && (s.rev % 2 ? -1 : 1) === d
      mount.scale.z = 0.64 + s.cooldown * 6
    }
    engines.visible = !!(keys.boost || s.throttle > 0.91) && s.speed > s.model.rotate * 0.78
    const target = keys.boost ? 1.52 : 0.72
    jetPower += (target - jetPower) * a
    for (const g of nozzles) g.scale.z = jetPower * (calm ? 1 : 1 + 0.042 * Math.sin(s.time * 62))
  }
  const profile = jet
    ? [
        [0.03, -1],
        [0.42, -0.71],
        [0.83, -0.4],
        [1, 0.25],
        [0.74, 0.84],
        [0.31, 1],
      ]
    : [
        [0.04, -1],
        [0.49, -0.969],
        [0.78, -0.88],
        [0.97, -0.78],
        [1, -0.65],
        [1, 0.36],
        [0.72, 0.66],
        [0.34, 0.89],
        [0.13, 1],
      ]
  const body = mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, z]) => new T.Vector2(r * wide, z * length)),
      32,
    ),
    white,
  )
  body.rotation.x = 1.57
  if (jet) {
    // An open tub with a separate translucent canopy. The head and mask
    // sit above the fuselage rather than being painted on the windscreen.
    ball(p, slate, 0, 0.576, -3.28, 0.753, 0.51, 2.58, 24)
    ball(p, 0x0e2336, 0, 0.882, -3.39, 0.627, 0.23, 1.893, 24)
    box(p, black, 0, 1.19, -2.71, 0.702, 0.688, 0.361).rotation.x = 0.21
    box(p, 0x535f60, 0, 1.42, -2.66, 0.532, 0.307, 0.233)
    ball(p, 0x687253, 0, 1.158, -3.2, 0.449, 0.277, 0.356)
    for (let d of [-1, 1]) {
      box(p, 0xbaa276, d * 0.216, 1.255, -3.448, 0.075, 0.321, 0.076).rotation.z = d * 0.286
      ball(p, 0x4b624f, d * 0.373, 1.14, -3.508, 0.108, 0.162, 0.406, 8)
      ball(p, 0x26272f, d * 0.256, 1.11, -3.916, 0.127, 0.127, 0.185, 8)
    }
    ball(p, 0xdfdbd2, 0, 1.474, -3.28, 0.274, 0.285, 0.288, 16)
    ball(p, 0x0a202e, 0, 1.475, -3.452, 0.251, 0.144, 0.177, 16)
    ball(p, 0x4a98bb, -0.05, 1.531, -3.562, 0.143, 0.029, 0.063, 10)
    ball(p, 0x3e524a, 0, 1.332, -3.523, 0.126, 0.116, 0.135)
    for (let k = 0; k < 10; k++)
      ball(
        p,
        k % 2 ? 0x435047 : 0x192c28,
        0.16 * Math.sin(k * 0.32),
        1.324 - 0.024 * k,
        -3.59 - 0.02 * k,
        0.046,
        0.046,
        0.057,
        6,
      )
    const windscreen = ball(
      root,
      new T.MeshPhongMaterial({
        color: drone ? 0xcc7867 : 0x66bfe6,
        specular: 0xf6ffff,
        shininess: 92,
        opacity: 0.226,
        transparent: true,
        depthWrite: false,
      }),
      0,
      1.018,
      -3.363,
      0.705,
      0.891,
      2.111,
      28,
    )
    for (let dz of [-1.09, 0.89]) {
      const arch = loop(p, edge, 0, 1.03, -3.363 + dz, 0.607, 0.037, 24)
      arch.scale.y = 1.277
    }
    for (let d of [-1, 1])
      rod(p, slate, d * 0.624, 1.074, -3.362, 0.057, 2.85, 8).rotation.x = 1.571
    box(p, 0x1c3541, 0, 1.19, -4.303, 0.749, 0.224, 0.321)
    box(p, 0x56a4aa, 0, 1.276, -4.213, 0.342, 0.149, 0.048)
    ball(p, white, 0, 0.826, -0.78, 0.711, 0.511, 2.29, 16)
    ball(p, slate, 0, 0.93, 1.426, 0.32, 0.167, 2.85, 16)
    rod(p, slate, 0, 0, -8.2, 0.029, 1.678, 12, 0.189).rotation.x = 1.57
    ball(p, red, 0, 0.127, 8.64, 0.208, 0.184, 0.419)
    box(p, slate, 0, 0.329, 8.722, 0.12, 0.124, 0.549)
  } else {
    ball(
      p,
      0x172c3f,
      0,
      0.38 * wide,
      -length * 0.815,
      wide * 0.817,
      0.478 * wide,
      length * 0.093,
      24,
    )
    box(p, white, 0, 0.59 * wide, -length * 0.87, 0.075, 0.67, length * 0.148).rotation.x = -0.42
  }
  for (let d of [-1, 1]) {
    const x = d * wide
    if (!jet) {
      box(p, red, x * 0.979, -0.14, -0.18 * length, 0.063, 0.13, 0.92 * length)
      box(p, silver, x * 0.983, -0.27, -0.18 * length, 0.049, 0.045, 0.956 * length)
      const count = heavy ? 21 : prop ? 3 : 9
      for (let j = 0; j < count; j++)
        ball(
          p,
          black,
          0.968 * x,
          0.23 * wide,
          length * (-0.59 + (0.928 * j) / count),
          0.069,
          prop ? 0.286 : 0.16,
          prop ? 0.346 : 0.116,
          10,
        )
    }
    if (jet) {
      foil(
        p,
        [
          [0, -5.9],
          [d * 1.4, -4],
          [d * 7.1, 2.85],
          [d * 7.1, 3.59],
          [d * 1.06, 3.04],
          [0, 4.88],
        ],
        white,
        -0.16,
        0.275,
      )
      foil(
        p,
        [
          [d * 6.51, 2.18],
          [d * 7.16, 2.89],
          [d * 7.16, 3.59],
          [d * 6.51, 3.51],
        ],
        red,
        0.121,
        0.02,
      )
      box(p, white, d * 1.08, -0.042, 1.24, 1.35, 1.31, 9.43)
      box(p, black, d * 1.08, -0.058, -3.49, 1, 0.9, 0.15)
      jetDetail(d)
      foil(
        p,
        [
          [0, 3.8],
          [d * 4.46, 6.58],
          [d * 4.63, 7.66],
          [d * 0.92, 7.1],
        ],
        white,
        0.01,
        0.19,
      )
    } else {
      const span = prop ? 7.7 : heavy ? 10.39 : 8.45,
        sweep = prop ? 0 : heavy ? 4.92 : 3.24
      const wing = foil(
        p,
        [
          [d * 0.34, -1.69],
          [d * span, sweep - 0.95],
          [d * span, sweep + 0.05],
          [d * 3, 1.36],
          [d * 0.42, 1.69],
        ],
        white,
        prop ? 0.59 : -0.48,
        0.2,
      )
      wing.rotation.order = 'ZXY'
      wing.rotation.z = d * 0.045
      const y = (prop ? 0.59 : -0.48) + span * 0.045
      box(p, red, d * (span - 0.26), y + 0.121, sweep - 0.48, 0.649, 0.246, 1.12)
      if (!prop) box(p, red, d * span, y + 0.627, sweep - 0.31, 0.115, 1.2, 0.92).rotation.x = 0.3
      box(
        p,
        mat(d === 1 ? 0x54ffb3 : 0xff3c3c, true),
        d * (span + 0.063),
        y + 0.23,
        sweep - 0.949,
        0.161,
        0.18,
        0.18,
      )
      foil(
        p,
        [
          [0, length * 0.58],
          [d * 3.74, length * 0.871],
          [d * 3.84, length * 0.965],
          [0, length * 0.892],
        ],
        white,
        0.17,
        0.155,
      )
      box(p, red, d * 3.6, 0.25, length * 0.921, 0.41, 0.234, 0.837)
      if (!drone) elevator(d, 0.8, length * 0.906, 0.242, 0.0188 * length, 2.52, 0xbdc9d5)
      if (!prop) {
        const a = (sweep + 0.05 - 1.36) / (span - 3)
        for (const dist of [3.49, 5.25, 6.78]) {
          const z = 1.36 + (dist - 3) * a
          ball(p, silver, d * dist, -0.451 + dist * 0.045, z - 0.14, 0.096, 0.126, 0.46, 8)
        }
        const stripe = box(
          p,
          0xb4c4d0,
          d * ((3 + span) / 2),
          -0.223 + 0.045 * ((3 + span) / 2),
          (1.36 + sweep + 0.05) / 2 - 0.395,
          (span - 3) * Math.sqrt(1 + a * a),
          0.031,
          0.044,
        )
        stripe.rotation.set(0, -d * Math.atan(a), d * 0.043, 'YXZ')
      }
    }
    if (!prop) {
      const nx = d * (jet ? 1.1 : heavy ? 4.31 : 1.61),
        nz = jet ? 5.76 : heavy ? -0.22 : 3.48,
        ny = jet ? 0 : heavy ? -1.31 : 0.37,
        r = jet ? 0.69 : heavy ? 0.92 : 0.59
      box(p, white, nx, ny + 0.35, nz, 0.25, heavy ? 1.24 : 0.34, 2.53)
      rod(p, jet ? silver : white, nx, ny, nz, r, jet ? 2.44 : 3.14, 24, 0.91).rotation.x = 1.57
      for (let t of [-1, 1]) {
        const z = nz + t * (jet ? 1.22 : 1.57)
        loop(p, silver, nx, ny, z, r * (t > 0 ? 0.83 : 0.93), 0.08)
        rod(p, black, nx, ny, z, r * (t > 0 ? 0.81 : 0.92), 0.16, 24).rotation.x = 1.57
        ball(p, silver, nx, ny, z + 0.1 * t, r * 0.27, r * 0.27, r * 0.41)
      }
      turbine(nx, ny, nz + (jet ? 1.22 : 1.57), r)
    }
    if (!drone) actuator(d)
    rod(gear, silver, d * 1.31, -1.06, 1.4, 0.097, 1.26, 8)
    rod(gear, black, d * 1.31, -1.59, 1.4, 0.41, 0.37, 14).rotation.z = 1.57
  }
  if (!jet) {
    tail(0, length * 0.936 - 3, 0.41, red, prop ? 0.64 : 1.1)
    box(p, white, 0, prop ? 2.07 : 3.42, length * 0.935, 0.269, 0.22, 1.38).rotation.x = 0.012
  }
  rod(gear, silver, 0, -1.04, -length * 0.63, 0.089, 1.41, 8)
  rod(gear, black, 0, -1.67, -length * 0.63, 0.326, 0.29, 16).rotation.z = 1.57
  if (prop) {
    for (let j = 0; j < 3; j++) {
      const g = group(blades, 0, 0, -length)
      g.rotation.z = j * 2.0944
      box(g, black, 0, 1, 0, 0.212, 1.94, 0.09)
      box(g, red, 0, 1.84, 0, 0.247, 0.163, 0.14)
    }
    ball(p, red, 0, 0, -length, 0.43, 0.43, 0.66)
  }
  bake(p)
  bake(gear)
  bake(blades)
  engines.visible = drone
  root.scale.setScalar(drone ? 0.79 : heavy ? 2.5 : prop ? 0.76 : 1)
  return { root, gear, blades, engines, update, lift: root.scale.x * 2.04 }
}

})();
