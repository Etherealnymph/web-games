/* Articulated near-field infantry. Reuse the very same mesh for all soldiers in a
 * uniform, transforming joints rather than creating characters per frame. */
window.Platoon = (scene) => {
  const { group, rod, box, ball, instances, bake, clamp, vec } = Kit
  const leather = 0x594533,
    sole = 0x262827,
    bolt = 0x919584,
    olive = 0x746641,
    skin = 0xcf916b,
    metal = 0x38434b
  const rows = []
  function batch(build, limit = 208) {
    const g = group()
    build(g)
    const geometry = instances(scene, bake(g), limit)
    rows.push(geometry)
    return geometry
  }
  // Distances are in metres and joint pivots use the same up axis as the scene.
  function uniform(t) {
    const coat = t ? 0x816f57 : 0x677a4d,
      pants = t ? 0x5d5246 : 0x4f6244,
      helmet = t ? 0x56534c : 0x455643,
      band = t ? 0xe46749 : 0x4abeee
    const trunk = batch((g) => {
      ball(g, coat, 0, 0.33, 0, 0.28, 0.37, 0.155, 10)
      rod(g, coat, 0, 0.23, 0, 0.224, 0.51, 10, 1.12).scale.z = 0.151
      rod(g, pants, 0, 0.036, 0, 0.229, 0.14, 10).scale.z = 0.16
      rod(g, leather, 0, 0.12, 0, 0.238, 0.092, 10).scale.z = 0.16
      box(g, bolt, 0, 0.12, -0.173, 0.09, 0.065, 0.022)
      rod(g, skin, 0, 0.61, 0, 0.097, 0.18, 8)
      rod(g, pants, 0, 0.566, 0, 0.125, 0.091, 8, 1.1)
      // Frame pack, rain roll with two leather keepers and a folded spade.
      box(g, 0x69583b, 0, 0.354, 0.179, 0.398, 0.444, 0.183)
      box(g, 0x897c52, 0, 0.464, 0.267, 0.41, 0.186, 0.036)
      box(g, olive, 0, 0.225, 0.276, 0.326, 0.124, 0.075)
      rod(g, 0x9a8d6c, 0, 0.597, 0.2, 0.086, 0.502, 10).rotation.z = Math.PI / 2
      for (const d of [-1, 1]) {
        box(g, leather, d * 0.131, 0.37, 0.3, 0.039, 0.46, 0.031)
        box(g, bolt, d * 0.131, 0.344, 0.32, 0.048, 0.038, 0.018)
        rod(g, leather, d * 0.131, 0.597, 0.2, 0.09, 0.036, 10).rotation.z = Math.PI / 2
        box(g, leather, d * 0.144, 0.373, -0.145, 0.061, 0.465, 0.022).rotation.z = -d * 0.23
        for (const x of [0.094, 0.187]) {
          box(g, olive, d * x, 0.178, -0.17, 0.079, 0.168, 0.085)
          box(g, 0x8c8052, d * x, 0.207, -0.215, 0.082, 0.067, 0.018)
          box(g, bolt, d * x, 0.185, -0.227, 0.016, 0.019, 0.009)
        }
        box(g, band, d * 0.2, 0.545, -0.054, 0.092, 0.026, 0.165)
        box(g, 0x9d865e, d * 0.21, 0.107, 0.102, 0.088, 0.141, 0.106)
      }
      for (let i = 0; i < 3; i++) box(g, bolt, 0, 0.289 + i * 0.085, -0.16, 0.015, 0.014, 0.01)
      rod(g, 0x805238, 0.225, 0.27, 0.213, 0.014, 0.45, 6).rotation.x = -0.16
      box(g, metal, 0.225, 0.448, 0.188, 0.107, 0.128, 0.022)
    })
    const head = batch((g) => {
      ball(g, skin, 0, 0.103, -0.022, 0.136, 0.182, 0.144, 10)
      box(g, skin, 0, 0.033, -0.057, 0.182, 0.128, 0.15)
      for (const side of [-1, 1]) {
        ball(g, skin, side * 0.13, 0.096, -0.017, 0.025, 0.042, 0.025, 6)
        box(g, leather, side * 0.116, 0.029, -0.048, 0.018, 0.164, 0.024).rotation.z = -side * 0.29
        box(g, 0x49372a, side * 0.056, 0.131, -0.15, 0.065, 0.016, 0.019).rotation.z = side * 0.11
        box(g, 0x382f26, side * 0.055, 0.105, -0.153, 0.025, 0.019, 0.012)
        box(g, 0x89644d, side * 0.053, 0.089, -0.145, 0.056, 0.009, 0.012)
      }
      box(g, skin, 0, 0.08, -0.157, 0.038, 0.068, 0.046).rotation.x = -0.21
      box(g, 0x794a34, 0, 0.015, -0.138, 0.069, 0.009, 0.009)
      box(g, leather, 0, -0.03, -0.127, 0.139, 0.021, 0.022)
      ball(g, helmet, 0, 0.227, 0, 0.196, 0.145, 0.197, 12)
      rod(g, helmet, 0, 0.194, 0, 0.213, 0.067, 14, 0.9)
      rod(g, pants, 0, 0.167, -0.008, 0.219, 0.015, 14)
      rod(g, olive, 0, 0.23, 0, 0.199, 0.036, 14, 0.97)
      box(g, band, 0, 0.246, 0.2, 0.068, 0.034, 0.013)
      box(g, helmet, 0, 0.186, -0.179, 0.192, 0.02, 0.105).rotation.x = -0.07
      box(g, bolt, 0, 0.238, -0.199, 0.04, 0.048, 0.011)
    })
    const thigh = batch((g) => {
      rod(g, pants, 0, -0.19, 0, 0.091, 0.39, 9, 1.24).scale.z = 0.116
      ball(g, pants, 0, -0.016, 0, 0.117, 0.12, 0.134, 8)
      box(g, coat, 0, -0.173, 0.002, 0.235, 0.17, 0.162)
      box(g, olive, 0, -0.131, 0.001, 0.239, 0.066, 0.168)
      ball(g, coat, 0, -0.395, -0.014, 0.097, 0.109, 0.099, 8)
    })
    const shin = batch((g) => {
      rod(g, pants, 0, -0.103, 0, 0.091, 0.213, 8, 1.06)
      rod(g, 0x797459, 0, -0.211, 0, 0.078, 0.146, 8, 1.16)
      for (let i = 0; i < 3; i++)
        rod(g, olive, 0, -0.161 - i * 0.044, 0, 0.092 - i * 0.003, 0.012, 8)
      rod(g, leather, 0, -0.308, 0, 0.081, 0.114, 8, 0.964)
      box(g, sole, 0, -0.382, -0.052, 0.166, 0.045, 0.294)
      box(g, leather, 0, -0.336, -0.049, 0.168, 0.068, 0.269)
      ball(g, leather, 0, -0.339, -0.136, 0.086, 0.054, 0.067, 6)
      for (let i = 0; i < 3; i++) box(g, 0xb39d76, 0, -0.27 - i * 0.019, -0.081, 0.075, 0.007, 0.01)
    })
    return {
      trunk,
      head,
      thigh,
      shin,
      arms: batch((g) => {
        for (const d of [-1, 1]) {
          // Shoulder, elbow, glove. Support hand meets the forward stock.
          const elbow = [d * 0.3, d > 0 ? -0.27 : -0.204, d > 0 ? -0.034 : -0.28]
          const grip = d > 0 ? [0.124, -0.107, -0.369] : [0.063, -0.07, -0.625]
          segment(g, coat, [d * 0.246, 0, 0], elbow, 0.098)
          segment(g, coat, elbow, grip, 0.077)
          ball(g, coat, d * 0.245, 0, 0, 0.109, 0.105, 0.109, 8)
          ball(g, pants, ...elbow, 0.087, 0.084, 0.086, 8)
          ball(g, leather, ...grip, 0.075, 0.068, 0.089, 8)
          const patch = group(g, d * 0.263, -0.077, d > 0 ? -0.01 : -0.104)
          patch.rotation.x = d > 0 ? 0.123 : 0.93
          rod(patch, band, 0, 0, 0, 0.102, 0.064, 9)
          box(patch, 0xf0eac6, d * 0.1, 0, 0, 0.009, 0.039, 0.043)
        }
      }),
    }
  }
  function segment(g, c, a, b, r) {
    const v = vec(...b).sub(vec(...a)),
      m = vec(...a).addScaledVector(v, 0.5)
    rod(g, c, m.x, m.y, m.z, r, v.length(), 8, 1.08).quaternion.setFromUnitVectors(
      vec(0, 1, 0),
      v.normalize(),
    )
  }
  const uniforms = [uniform(0), uniform(1)]
  const rifles = Array.from({ length: 4 }, (_, i) =>
    batch((g) => {
      const x = 0.117
      box(g, 0x805238, x, -0.018, -0.222, 0.076, 0.104, 0.36)
      box(g, metal, x, 0.008, -0.494, 0.074, 0.093, 0.361)
      box(g, 0x805238, x, -0.037, -0.641, 0.076, 0.067, 0.234)
      box(g, metal, x, -0.109, -0.354, 0.059, 0.175, 0.072).rotation.x = 0.29
      const len = [0.246, 0.491, 0.16, 0.294][i]
      rod(g, metal, x, 0.027, -0.721 - len * 0.5, 0.024, len + 0.165, 8).rotation.x = Math.PI / 2
      box(g, metal, x, 0.06, -0.79 - len, 0.019, 0.07, 0.029)
      box(
        g,
        0x252c2e,
        x,
        -0.095,
        -0.489,
        i === 3 ? 0.156 : 0.056,
        i === 1 ? 0.13 : 0.208,
        0.099,
      ).rotation.x = i === 0 ? 0.31 : 0
      if (i === 1) {
        box(g, metal, x, 0.072, -0.441, 0.035, 0.061, 0.136)
        rod(g, 0x242622, x, 0.103, -0.467, 0.046, 0.315, 8).rotation.x = Math.PI / 2
      }
      if (i === 3) rod(g, metal, x, 0.023, -0.819, 0.041, 0.294, 8).rotation.x = Math.PI / 2
    }),
  )
  const medic = batch((g) => {
    box(g, 0xf1e7c3, 0, 0.465, 0.29, 0.147, 0.137, 0.01)
    box(g, 0x29876d, 0, 0.465, 0.298, 0.038, 0.108, 0.009)
    box(g, 0x29876d, 0, 0.465, 0.298, 0.11, 0.037, 0.009)
  })
  const root = new THREE.Object3D(),
    node = new THREE.Object3D(),
    local = new THREE.Object3D()
  root.add(node)
  const write = (piece, x, y, z, rx = 0, ry = 0, rz = 0) => {
    node.position.set(x, y, z)
    node.rotation.set(rx, ry, rz, 'YXZ')
    node.updateMatrix()
    local.matrix.multiplyMatrices(root.matrix, node.matrix)
    piece.push(local)
  }
  // Kit.instances only needs an already-computed matrix from this proxy.
  local.updateMatrix = () => {}
  function draw(u, v, t, calm) {
    const b = uniforms[u.team],
      run = clamp(u.move * 0.19, 0, 1),
      phase = t * 11 + u.id * 1.27
    const crouch = u.crouch ? 1 : 0
    const bend = 0.12 + 0.89 * crouch,
      pace = run * (crouch ? 0.27 : 0.55)
    const drop = u.drop ? 0.42 : 0
    const stride = Math.sin(phase) * pace
    const bounce = calm ? 0 : Math.cos(phase * 2) * run * 0.035
    const hip = 0.831 - crouch * 0.358 + bounce
    const aim = clamp(v.pitch, -0.85, 0.94) - Math.min(1, u.reload) * 0.67
    const sway = calm ? 0 : Math.sin(phase) * run * 0.067
    root.position.set(v.x, v.y, v.z)
    root.rotation.set(0, -v.yaw, 0)
    root.updateMatrix()
    const lean = -0.08 - 0.13 * run - 0.17 * crouch,
      topZ = lean * 0.53
    write(b.trunk, 0, hip, 0, lean, sway)
    if (u.role === 2) write(medic, 0, hip, 0, lean, sway)
    write(b.head, 0, hip + 0.628, topZ - 0.049, aim * 0.49 - 0.065)
    const recoil = calm ? 0 : u.flash * 0.54
    write(b.arms, 0, hip + 0.48, topZ + recoil, aim, sway)
    write(rifles[u.role], 0, hip + 0.48, topZ + recoil, aim, sway)
    for (const d of [-1, 1]) {
      const lift = drop + 0.41 * Math.max(0, -Math.cos(phase) * d) * pace
      const thigh = bend + stride * d + lift,
        shin = -bend + stride * d - lift * 1.98
      write(b.thigh, d * 0.122, hip, 0, thigh)
      write(b.shin, d * 0.122, hip - 0.395 * Math.cos(thigh), -0.395 * Math.sin(thigh), shin)
    }
  }
  return { draw, flush: () => rows.forEach((row) => row.flush()) }
}
