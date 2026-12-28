/* Field margins and local architecture. Only decorative objects with a low
 * profile are added outside the cover grid. Walls share the simulation layout. */
window.FieldWorks = (scene, b, center) => {
  const { ground } = Field,
    { map, night } = b.opts
  const { group, box, ball, rod, mesh, bake, rng, instances } = Kit
  const T = THREE,
    r = rng(572 + map),
    timber = 0x74543b,
    edge = 0x47423a
  const verges = group(scene)
  const grassPositions = [],
    grassColors = [],
    tips = [],
    c = new T.Color()
  const high = prefs.state.quality !== 'low'
  function plant(x, z, h, flower) {
    const y = ground(x, z, map) - 0.07
    if (y < 0.05) return
    for (let i = 0; i < 5; i++) {
      const a = r() * 6.28,
        vx = Math.cos(a),
        vz = Math.sin(a),
        dx = x + vx * r() * 0.27,
        dz = z + vz * r() * 0.27
      const w = 0.026 + r() * 0.031,
        q = h * (0.47 + 0.58 * r()),
        s = q * (r() - 0.4)
      grassPositions.push(
        dx - vz * w,
        y,
        dz + vx * w,
        dx + vz * w,
        y,
        dz - vx * w,
        dx + vx * s,
        y + q,
        dz + vz * s,
      )
      c.set(map === 2 ? 0xb6a37b : r() > 0.48 ? 0x838d40 : 0x617835).multiplyScalar(
        0.63 + r() * 0.45,
      )
      grassColors.push(
        c.r * 0.31,
        c.g * 0.41,
        c.b * 0.23,
        c.r * 0.48,
        c.g * 0.54,
        c.b * 0.3,
        c.r * 1.67,
        c.g * 1.52,
        c.b,
      )
      tips.push(0, 0, 1)
      if (flower && i === 0) {
        const fx = dx + vx * s,
          fz = dz + vz * s,
          fy = y + q
        grassPositions.push(fx - 0.052, fy, fz, fx + 0.053, fy, fz, fx, fy + 0.086, fz + 0.037)
        c.set(r() < 0.72 ? 0xffe5af : 0xea744a)
        grassColors.push(c.r, c.g, c.b, c.r, c.g, c.b, c.r, c.g, c.b)
        tips.push(1, 1, 1)
      }
    }
  }
  for (let t = 0; t < (high ? 6500 : 1600); t++) {
    const z = r() * 304 - 152,
      dx = 6.61 + Math.pow(r(), 2) * 24
    const x = center + (r() > 0.5 ? dx : -dx)
    if (map === 2 && Math.abs(z) < 18) continue
    plant(x, z, 0.22 + r() * 0.55, r() < 0.1)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(grassPositions, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(grassColors, 3))
  g.setAttribute('tip', new T.Float32BufferAttribute(tips, 1))
  const wind = { value: 0 }
  const grass = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true })
  grass.onBeforeCompile = (shader) => {
    shader.uniforms.gust = wind
    shader.vertexShader =
      'attribute float tip; uniform float gust;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      vec3 transformed=position;
      transformed.x+=tip*.075*(sin(.51*position.z+gust*1.2)+.64*sin(.66*position.x+gust));
      transformed.z+=tip*.049*cos(.21*position.x+gust*1.74);
      transformed.y-=tip*smoothstep(83.,140.,distance(position.xz,cameraPosition.xz))*.76;
    `,
      )
  }
  const grassMesh = mesh(scene, g, grass)
  if (night) grass.color.set(0x4d5b71)
  const trees = group(),
    shrubs = group()
  rod(trees, timber, 0, 2.86, 0, 0.32, 5.92, 8, 0.52)
  for (let k = 0; k < 7; k++) {
    const a = k * 2.4,
      x = Math.sin(a),
      z = Math.cos(a)
    const arm = group(trees, 0, 3.4 + k * 0.46, 0)
    arm.rotation.y = a
    rod(arm, 0x584838, 0, 0.24, 0.85, 0.124, 2.72, 6, 0.49).rotation.x = 1.05
    if (map === 1) {
      const leaf = group(arm, 0, 3 - k * 0.46, 0)
      for (let j = 0; j < 4; j++) {
        const m = box(
          leaf,
          j % 2 ? 0x547738 : 0x63984b,
          0,
          0.54 * Math.sin(j * 1.16),
          j + 0.52,
          0.82 - j * 0.15,
          0.11,
          1.42,
        )
        m.rotation.x = -0.5 + j * 0.42
      }
    } else {
      const w = k > 4 ? 1.76 : 1.58
      ball(
        trees,
        [0x546b38, 0x656f35, 0x697d40, 0x526c3a][k % 4],
        x * w,
        5 + k * 0.445,
        z * w,
        2.1,
        2.32,
        2.08,
        7,
      )
      ball(
        trees,
        k % 2 ? 0x87984e : 0x738842,
        x * w * 1.28,
        6.36 + k * 0.41,
        z * w * 1.34,
        1.4,
        1.064,
        1.34,
        6,
      )
    }
  }
  for (let i = 0; i < 5; i++) {
    const x = r() - 0.5,
      z = r() - 0.5
    ball(
      shrubs,
      map === 2 ? 0x637560 : [0x405f35, 0x527238, 0x789348, 0x627e37][i % 4],
      x,
      0.23 + i * 0.075,
      z,
      0.64,
      0.337,
      0.523,
      6,
    )
    if (map === 2) ball(shrubs, 0xdee7e4, x, 0.372 + i * 0.075, z, 0.68, 0.261, 0.55, 6)
  }
  const a = instances(scene, bake(trees), 110),
    shrub = instances(scene, bake(shrubs), 1240),
    pose = new T.Object3D()
  for (const d of [-1, 1]) {
    for (let i = 0; i < 44; i++) {
      const z = i * 8 - 170,
        dx = d * (i % 5 === 0 ? 9 : 9.6),
        x = center + dx,
        y = ground(x, z, map)
      if (y < 1 || Math.abs(z) < 16 || (map === 2 && Math.abs(z) < 27)) continue
      if (i % 2) {
        for (let j = 0; j < 2; j++) {
          const px = center + (dx - 1.4 * d),
            pz = z + j * 3.1
          box(verges, timber, px, y + 0.42, pz, 0.164, 0.924, 0.155)
          box(verges, 0xb2a68d, px, y + 0.891, pz, 0.166, 0.088, 0.157)
        }
        for (let j = 0; j < 2; j++)
          box(
            verges,
            j ? timber : 0x947454,
            x - 1.4 * d,
            y + 0.293 + j * 0.391,
            z + 1.49,
            0.091,
            0.117,
            3.42,
          )
      }
      if (i % 4 === 0 || i % 7 === 1) continue
      for (let j = 0; j < 6; j++) {
        const xx = x + r() * 1.2,
          zz = z + j * 1.27
        pose.position.set(xx, ground(xx, zz, map), zz)
        pose.rotation.y = r() * 6.28
        pose.scale.set(1, 0.42 + r() * 0.54, 1.22)
        shrub.push(pose)
      }
    }
    if (map !== 2)
      for (let i = 0; i < 24; i++) {
        const z = -214 + 18 * i + r() * 9,
          xx = center + d * (12.7 + r() * 6),
          yy = ground(xx, z, map)
        if (yy < 0.2 || Math.abs(z) < 18 || b.cover.block(xx, z, 1, yy)) continue
        pose.position.set(xx, yy - 0.34, z)
        pose.rotation.y = r() * 6.28
        pose.scale.setScalar(0.59 + r() * 0.68)
        a.push(pose)
      }
  }
  for (const p of b.points) {
    for (let j = 0; j < 10; j++) {
      const angle = r() * 6.28,
        dist = 33 + r() * 148
      const x = p.x + Math.cos(angle) * dist,
        z = p.z + Math.sin(angle) * dist
      for (let k = 0; k < 9; k++) {
        const xx = x + Math.sin(angle) * k * 1.26,
          zz = z + Math.cos(angle) * k * 1.26,
          yy = ground(xx, zz, map)
        if (
          (Math.abs(xx - center) < 11.8 && Math.abs(zz) < 220) ||
          yy < 0.1 ||
          (map === 2 && Math.abs(zz) < 17)
        )
          continue
        pose.position.set(xx, yy, zz)
        pose.rotation.y = r() * 6.28
        pose.scale.set(1.26, 0.53 + r() * 0.32, 1.33)
        shrub.push(pose)
      }
    }
  }
  // Road markers and worn curb stones.
  for (let z = -147; z < 150; z += 12)
    for (const d of [-1, 1]) {
      const x = center + d * 6.92,
        y = ground(x, z, map)
      if (y < 0.4) continue
      box(verges, 0xa59d89, x, y + 0.28, z, 0.25, 0.64, 0.24)
      box(verges, d === 1 ? 0xb05741 : edge, x, y + 0.48, z, 0.26, 0.13, 0.25)
      for (let j = 0; j < 6; j++) {
        const dx = x - 0.31 * d,
          t = z + j * 2
        box(
          verges,
          j % 2 ? 0x918878 : 0x9a9380,
          dx,
          ground(dx, t, map) + 0.084,
          t,
          0.32,
          0.14,
          1.986,
        )
      }
    }
  bake(verges)
  a.flush()
  shrub.flush()
  return (t, cam) => {
    wind.value = prefs.calm ? 0 : t
    grassMesh.visible = Math.abs(cam.x - center) < 166 && Math.abs(cam.z) < 294 && cam.y < 123
  }
}
