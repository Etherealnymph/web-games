/* Instruments use world state directly. The radar and the large map share
 * their search volumes with the CPU pilot's detection code. */
window.Instruments = (s, scape, scene, screen, tools) => {
  const { $, clamp, vec } = Kit
  const { showText, path, panel, circle, c } = tools
  const { local, world, move, distance } = Air
  const pd = new THREE.PerspectiveCamera(48, 1, 0.35, 140000)
  const pip = $('bombLens'),
    desk = $('switches')
  let bounds = null
  const warn = '#ff9673',
    turq = '#77f5e6',
    dim = '#8ba6b8',
    led = '#d1f8ff'
  function sector(ctx, p, x, y, small) {
    const { sees, radius, half } = Air.exercises.sensor(s, p)
    ctx.save()
    const cx = x(p),
      cy = y(p)
    ctx.beginPath()
    ctx.moveTo(cx, cy)
    for (let i = 0; i <= 24; i++) {
      const v = move(p, p.angle - half + (2 * half * i) / 24, radius)
      ctx.lineTo(x(v), y(v))
    }
    ctx.closePath()
    ctx.fillStyle = sees ? '#f43f3945' : '#f6a22833'
    ctx.strokeStyle = sees ? '#f63f35' : '#eda633'
    ctx.lineWidth = small ? 1 : 2
    ctx.fill()
    ctx.stroke()
    ctx.translate(cx, cy)
    ctx.rotate(p.angle)
    ctx.fillStyle = sees ? '#ff584c' : '#fdaf2e'
    ctx.strokeStyle = '#362b26'
    const icon = new Path2D('M0 -10L7 8L0 5L-7 8Z')
    if (small) ctx.scale(0.66, 0.66)
    ctx.fill(icon)
    ctx.stroke(icon)
    ctx.restore()
  }
  function radar(x, y, k) {
    const rx = (a) => x + local(s, a).x * k,
      ry = (a) => y + local(s, a).z * k
    for (const a of s.enemies) sector(c, a, rx, ry, true)
    for (const p of s.shots) if (p.enemy && p.missile) circle(rx(p), ry(p), 1.96, '#ffbcb0')
    for (const t of s.exercise.targets) circle(rx(t), ry(t), 4, '#ffe477', true, 1.5)
  }
  function labels() {
    return scape.labels
      .filter((l) => !l.hub)
      .map((a) => ({ ...world(scape.origin, a.x, a.z), alt: a.y, name: a.name }))
      .filter((a) => distance(s, a) < 46000)
      .sort((a, b) => distance(s, a) - distance(s, b))
  }
  // Draw the same generated districts and waterways at street scale. Keep
  // geography and airports usable if the aircraft crosses the date line.
  function streets(ctx, lon, lat, dark, zoom) {
    ctx.save()
    for (const m of scape.cities) {
      const xy = (u, v) => world(scape.origin, m.x + u, m.z + v)
      const centre = xy(0, 0),
        x = lon(centre.lon),
        y = lat(centre.lat)
      const scaleX = (lon(xy(1000, 0).lon) - x) / 1000,
        scaleY = (lat(xy(0, 1000).lat) - y) / 1000
      if (
        scaleX <= 0 ||
        scaleX > 2 ||
        Math.abs(x - ctx.canvas.width / 2) > ctx.canvas.width * 0.5 + scaleX * 5300 ||
        Math.abs(y - ctx.canvas.height / 2) > ctx.canvas.height * 0.5 + scaleY * 5300
      )
        continue
      ctx.save()
      ctx.translate(x, y)
      ctx.scale(scaleX, scaleY)
      ctx.beginPath()
      ctx.arc(0, 0, 4300, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = dark ? '#364957' : '#c4d4d4'
      ctx.fillRect(-4300, -4300, 8600, 8600)
      ctx.strokeStyle = dark ? '#546d78' : '#dde9e6'
      ctx.beginPath()
      for (let n = -18; n <= 18; n++) {
        ctx.moveTo(n * 230, -4400)
        ctx.lineTo(n * 230, 4400)
        ctx.moveTo(-4400, n * 230)
        ctx.lineTo(4400, n * 230)
      }
      ctx.lineWidth = 25
      ctx.stroke()
      if (m.river) {
        const river = (z) => -725 + Math.sin(z * 0.00124) * 700 + Math.sin(z * 0.00047) * 795
        ctx.strokeStyle = dark ? '#162f45' : '#75b5d2'
        ctx.lineWidth = 621
        ctx.beginPath()
        for (let z = -4500; z <= 4500; z += 94) ctx.lineTo(river(z), z)
        ctx.stroke()
        ctx.strokeStyle = dark ? '#98a5a9' : '#f8f8ea'
        ctx.lineWidth = 34
        ctx.beginPath()
        for (const z of [-2440, -750, 1850, 3380]) {
          ctx.moveTo(river(z) - 510, z)
          ctx.lineTo(river(z) + 510, z)
        }
        ctx.stroke()
      }
      ctx.restore()
    }
    ctx.restore()
  }
  function chart(ctx, projection, zoom) {
    const x = (a) => projection.x(a.lon),
      y = (a) => projection.y(a.lat)
    ctx.save()
    if (zoom >= 530) {
      const placed = []
      for (const m of labels()) {
        const ax = x(m),
          ay = y(m)
        if (ax < 0 || ax > ctx.canvas.width || ay < 8 || ay > ctx.canvas.height) continue
        const selected = s.beacon?.name === m.name
        ctx.beginPath()
        ctx.arc(ax, ay, selected ? 9 : 5, 0, Math.PI * 2)
        ctx.fillStyle = selected ? '#ffc045' : '#28aaa9'
        ctx.fill()
        if (!selected && placed.some(([u, v]) => Math.abs(ax - u) < 169 && Math.abs(ay - v) < 28))
          continue
        ctx.font = '600 18px "Microsoft YaHei"'
        ctx.textAlign = 'center'
        ctx.fillStyle = selected ? '#ffc045' : '#b7ffed'
        ctx.strokeStyle = '#1a3543'
        ctx.lineWidth = 4
        ctx.strokeText(m.name, ax, ay - 19)
        ctx.fillText(m.name, ax, ay - 19)
        placed.push([ax, ay])
      }
      for (const a of s.enemies) sector(ctx, a, x, y, false)
      for (const a of s.exercise.targets) {
        ctx.beginPath()
        ctx.arc(x(a), y(a), 8, 0, Math.PI * 2)
        ctx.strokeStyle = '#ffa343'
        ctx.lineWidth = 4
        ctx.stroke()
      }
      const last = s.exercise.lastSeen
      if (s.exercise.search && last) {
        ctx.beginPath()
        ctx.arc(x(last), y(last), 25, 0, Math.PI * 2)
        ctx.setLineDash([6, 6])
        ctx.strokeStyle = '#ffb561'
        ctx.stroke()
        ctx.setLineDash([])
      }
    }
    if (s.beacon) {
      ctx.beginPath()
      ctx.moveTo(x(s), y(s))
      ctx.lineTo(x(s.beacon), y(s.beacon))
      ctx.strokeStyle = '#fac76c'
      ctx.lineWidth = 2
      ctx.setLineDash([5, 4])
      ctx.stroke()
    }
    ctx.restore()
  }
  const focus = () => {
    const e = s.exercise
    if (e.follow) return null
    return (
      s.shots.find((p) => p.bomb && p.serial === e.dropId) ||
      (e.lastImpact && s.time - e.lastImpact.at < 1.1 ? e.lastImpact : null)
    )
  }
  function perspective(camera, p) {
    const { x, z } = local(scape.origin, p)
    const a = p.heading ?? s.heading,
      dx = Math.sin(a),
      dz = -Math.cos(a)
    const contact = Math.max(0, p.alt - scape.groundAt(p))
    const span = clamp(141 - contact * 0.73, 19, 141)
    const trail = p.bomb ? span : 261
    camera.position.set(
      x - dx * trail + dz * trail * 0.37,
      p.alt + trail * 0.47 + 5,
      z - dz * trail - dx * trail * 0.37,
    )
    camera.lookAt(x + dx * 2, p.alt + 0.36, z + dz * 2)
    camera.updateProjectionMatrix()
  }
  // A second, scissored viewport. There is no second WebGL context, texture copy
  // or CPU readback. Normal view and depth range are restored after the pass.
  function feed(w, h, mobile) {
    const drop = focus()
    if (!drop) {
      pip.hidden = true
      bounds = null
      return
    }
    const slim = w < 580,
      low = h < 490
    const width = Math.round(
      slim ? clamp(w * 0.35, 100, 163) : low ? 119 : clamp(w * 0.204, 175, 310),
    )
    const height = Math.round(width * 0.577)
    const left = slim ? 9 : w - width - 18
    const top = slim ? Math.min(139, Math.max(102, (h - 100) * 0.21)) : low ? 55 : mobile ? 78 : 128
    const tag = [left, top, width, height].join('/')
    if (bounds?.tag !== tag) {
      bounds = { left, top, width, height, tag }
      Object.assign(pip.style, {
        left: left + 'px',
        top: top + 'px',
        width: width + 'px',
        height: height + 'px',
      })
    }
    pip.hidden = false
    const rd = screen.renderer
    pd.aspect = width / height
    perspective(pd, drop)
    rd.setScissorTest(true)
    rd.setScissor(left, h - top - height, width, height)
    rd.setViewport(left, h - top - height, width, height)
    try {
      rd.render(scene, pd)
    } finally {
      rd.setScissorTest(false)
      rd.setViewport(0, 0, w, h)
    }
    c.save()
    c.strokeStyle = '#abcddd'
    c.lineWidth = 1.6
    c.strokeRect(left - 0.6, top - 0.6, width + 1.2, height + 1.2)
    panel(left, top, width, 19, '#091827cb', 1)
    showText(drop.bomb ? '跟弹 · Z' : '落点', left + 6, top + 9, 10, '#ffe7b4', 'left')
    showText(
      drop.bomb ? Math.round(Math.max(0, drop.alt - scape.groundAt(drop))) + ' m' : '命中区',
      left + width - 7,
      top + 9,
      10,
      '#e4fbff',
      'right',
    )
    c.restore()
  }
  function search(w, h, mobile) {
    const e = s.exercise
    if (s.task !== 7 || e.follow) return
    const x = mobile ? w * 0.5 : 119,
      y = mobile ? (w < 530 ? 144 : h < 480 ? 137 : 164) : 145
    const width = mobile ? 180 : 206
    const watched = e.spotted || e.trace > 0
    const time = e.search ? 21 - e.unseen : 3 - e.unseen
    panel(x - width / 2, y - 16, width, mobile ? 32 : 51, '#071b2bd6')
    showText(
      (watched
        ? e.trace > 0
          ? '开火暴露'
          : '被发现 × ' + e.spotted
        : e.search
          ? '搜索 ' + time.toFixed(1) + ' s'
          : '脱离 ' + time.toFixed(1) + ' s') +
        '  /  ' +
        Math.max(0, Math.ceil(135 - e.pursuitTime)) +
        ' s',
      x,
      y - 3,
      12,
      watched ? warn : turq,
    )
    panel(x - width / 2 + 10, y + 7, width - 20, 3, '#425062')
    const t = clamp((e.unseen - (e.search ? 3 : 0)) / (e.search ? 18 : 3), 0, 1)
    panel(x - width / 2 + 10, y + 7, Math.max(1, (width - 20) * t), 3, turq)
    if (!mobile) showText('M 搜索扇区   ·   X 释放干扰', x, y + 23, 11, '#cee3ec')
  }
  function hood(w, h, mobile, y) {
    const p = c.createLinearGradient(0, y - 16, 0, y + 18)
    p.addColorStop(0, '#0e1c29')
    p.addColorStop(0.25, '#475e69')
    p.addColorStop(0.43, '#243945')
    p.addColorStop(1, '#304351')
    panel(-8, y - 6, w + 16, 25, p, 9)
    for (let i = 0; i < Math.floor(w / 86); i++) {
      const x = 32 + i * 86
      circle(x, y + 4, 3.5, '#18252b')
      circle(x, y + 4, 2.2, '#66808e')
      path([x - 1.6, y + 5, x + 1.6, y + 3], '#233540', 1)
    }
    if (mobile || w < 1070) return
    // Back-lit segmented strips sit at the edges of the glareshield.
    for (const d of [-1, 1]) {
      const x = w * 0.5 + (w * 0.5 - 125) * d
      panel(x - 92, y + 20, 184, 35, '#081723', 5)
      const items =
        d < 0
          ? [
              ['ENG', s.throttle > 0.01],
              ['GEAR', s.gear],
              ['NAV', s.auto],
              ['APU', s.grounded],
            ]
          : [
              ['RAD', s.exercise.intercept],
              ['TRK', s.lock > 0.95],
              ['FLR', s.exercise.evade > 0],
              ['ARM', s.exercise.sight],
            ]
      items.forEach(([name, on], i) => {
        panel(x - 87 + i * 44, y + 25, 41, 23, on ? '#255648' : '#172a36', 3)
        showText(name, x - 66 + i * 44, y + 36, 10, on ? '#a7ffca' : '#7c98a8')
      })
    }
  }
  function systems(x, cy, r, w, h, mobile) {
    // A responsive centre pedestal, deliberately kept clear of both thumb pads.
    if (mobile || w < 998) return
    const room = Math.min(w / 2 - 290 - r * 3.98, r * 2.2)
    if (room > 70) {
      for (const side of [-1, 1]) {
        const left = x + side * (4 * r + room * 0.5) - room * 0.5
        panel(left, cy - r * 0.9, room, r * 1.77, '#050b12', 8)
        panel(left + 5, cy - r * 0.9 + 5, room - 10, r * 1.77 - 10, '#0b2130', 6)
        for (let i = 0; i < 2; i++) {
          const v =
            side === 1
              ? i
                ? s.hp / s.maxHp
                : s.exercise.temperature
              : i
                ? s.gearPosition
                : s.throttle
          const tx = left + room * 0.5,
            ty = cy + r * (i * 0.78 - 0.58)
          showText(side === 1 ? (i ? '机体' : '热度') : i ? '起落架' : '油门', tx, ty, 11, dim)
          const ink = side === 1 && !i && v > 0.8 ? warn : turq
          showText(Math.round(v * 100) + '%', tx, ty + r * 0.225, 13, ink)
          for (let j = 0; j < 10; j++) {
            panel(
              left + 9 + j * (room - 16) * 0.1,
              ty + r * 0.39,
              (room - 19) * 0.1 - 1,
              r * 0.098,
              v * 10 > j ? ink : '#344656',
              1,
            )
          }
        }
      }
    }
    for (const side of [-1, 1]) {
      const px = x + side * r * 2.84
      for (const d of [-1, 1])
        for (const q of [-1, 1]) {
          circle(px + r * 0.81 * q, cy + r * 0.84 * d, 3, '#0c161e')
          circle(px + r * 0.81 * q, cy + r * 0.84 * d, 1.8, '#70818d')
        }
    }
    showText(
      '垂直速度  ' + (s.vs >= 0 ? '+' : '') + s.vs.toFixed(1) + ' m/s',
      x,
      cy - r * 0.672,
      11,
      led,
    )
  }
  function switches(active, mobile, w, h) {
    const show = active && !mobile && w >= 998 && h >= 582
    if (desk.hidden === show) desk.hidden = !show
    if (active !== $('hud').classList.contains('onDeck'))
      $('hud').classList.toggle('onDeck', active)
    if (show) {
      const e = s.exercise
      const states = [s.gear, s.auto || e.assist || e.follow, s.levelTime > 0, e.sight]
      for (let i = 0; i < 4; i++) {
        const btn = desk.children[i]
        if (btn.getAttribute('aria-pressed') !== String(!!states[i]))
          btn.setAttribute('aria-pressed', !!states[i])
      }
      const mode = s.task === 6 ? '跟弹' : e.intercept ? '跟踪' : '领航'
      if (desk.children[1].querySelector('span').textContent !== mode)
        desk.children[1].querySelector('span').textContent = mode
    }
  }
  return { streets, chart, labels, radar, hood, systems, switches, feed, search }
}
