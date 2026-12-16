(() => {
  const canvas = document.querySelector('.skater canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  // All positions use a 1000-unit-wide skater, including the two blade contacts.
  const blades = [[285, 1172], [535, 1205]]
  // Both trails recede toward a shared point on the ice, left of the player.
  function project(x, y, depth, spread = 0) {
    const scale = 1 / (1 + depth)
    return {
      x: x + (-240 + spread - x) * (1 - scale),
      y: y + (875 - y) * (1 - scale),
      scale
    }
  }
  const random = Math.random
  const chips = Array.from({length: 340}, (_, i) => {
    const [x, y] = blades[i % 3 ? 1 : 0]
    const height = 6 + random() ** 3 * 166
    return {
      x: x + random() * 63, y: y + random() * 10,
      height, depth: .48 + random() * 1.15, spread: (random() - .5) * 465,
      life: .35 + height / 550 + random() * .32,
      phase: random(), size: 2.5 + random() ** 3 * 6.5,
      spin: random() * 8, alpha: .4 + random() * .6
    }
  })

  // Cache the soft edges so that no blur filters run per frame.
  function glow(color) {
    const sprite = document.createElement('canvas')
    sprite.width = sprite.height = 192
    const brush = sprite.getContext('2d')
    const gradient = brush.createRadialGradient(96,96,0,96,96,96)
    gradient.addColorStop(0, color)
    gradient.addColorStop(.45, color + '72')
    gradient.addColorStop(1, color + '00')
    brush.fillStyle = gradient
    brush.fillRect(0,0,192,192)
    return sprite
  }
  const green = glow('#06ffac')
  const frost = glow('#c9faff')
  function mist(sprite, x, y, w, h, angle, opacity) {
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.globalAlpha = opacity
    ctx.drawImage(sprite,-w,-h,2*w,2*h)
    ctx.restore()
  }

  function resize() {
    const density = Math.min(2, devicePixelRatio)
    canvas.width = Math.round(canvas.clientWidth * density)
    canvas.height = Math.round(canvas.clientHeight * density)
    ctx.setTransform(canvas.width / 2080,0,0,canvas.height / 1310,canvas.width * 400 / 2080,0)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  let frame, last = 0, visible = true
  function draw(now) {
    frame = requestAnimationFrame(draw)
    if (now - last < 30) return
    last = now
    const t = now / 1000
    ctx.clearRect(-400,0,2080,1310)
    ctx.globalCompositeOperation = 'lighter'
    const iceTime = t * .6
    const pulse = .8 + .2 * Math.sin(iceTime * 3)
    mist(green, 170, 525, 350, 480, -.28, .43 * pulse)
    for (let i = 0; i < 13; i++) {
      const p = (t * .47 + i / 13) % 1
      const y = 235 + (i * 197 % 583) - p * 110 + 35 * Math.sin(t * 2 + i)
      mist(green, 220 - p * 385, y, 220 + p * 95, 48 + p * 52,
        .23 + .08 * Math.sin(t + i), .36 * Math.sin(Math.PI * p) * (1 - p))
    }
    for (const [x,y] of blades) {
      mist(frost, x + 22, y + 3, 146, 10, 0, .66)
      const trail = project(x, y, .22)
      const tilt = Math.atan2(y - trail.y, x - trail.x)
      mist(frost, trail.x, trail.y, 205, 51, tilt, .34 * pulse)
      for (let i = 0; i < 8; i++) {
        const p = (iceTime * 1.08 + i / 8) % 1
        const fog = project(x + 25, y, p * 1.25, 90 * Math.sin(i * 5))
        mist(frost, fog.x, fog.y, 100 + p * 55, 22 + p * 56, tilt, .24 * (1 - p) ** 2)
      }
    }
    ctx.fillStyle = '#eaffff'
    for (const chip of chips) {
      const p = (iceTime / chip.life + chip.phase) % 1
      const point = project(chip.x, chip.y, chip.depth * p, chip.spread)
      const x = point.x
      const y = point.y - 4 * p * (1 - p) * chip.height * point.scale * pulse
      const size = chip.size * point.scale
      ctx.globalAlpha = chip.alpha * (1 - p ** 1.5)
      const angle = chip.spin * p
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x - size * (1.7 + Math.cos(angle)), y - size * (1.4 + Math.sin(angle)))
      ctx.lineTo(x - size, y + size * .5)
      ctx.fill()
    }
  }
  function update() {
    cancelAnimationFrame(frame)
    if (!visible || document.hidden || reduce.matches) return
    resize()
    frame = requestAnimationFrame(draw)
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(canvas)
  document.addEventListener('visibilitychange', update)
  reduce.addEventListener('change', update)
  update()
})()
