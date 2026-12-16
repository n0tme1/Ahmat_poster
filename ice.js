(() => {
  const canvas = document.querySelector('.skater canvas')
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  // All positions use a 1000-unit-wide skater, including the two blade contacts.
  const blades = [[285, 1172], [535, 1205]]
  const random = Math.random
  const chips = Array.from({length: 340}, (_, i) => {
    const [x, y] = blades[i % 3 ? 1 : 0]
    const height = 8 + random() ** 3 * 217
    return {
      x: x + random() * 63, y: y + random() * 10,
      height, distance: 145 + random() * 480 + height * .8,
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
    ctx.setTransform(canvas.width / 1680,0,0,canvas.height / 1310,0,0)
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)

  let frame, last = 0
  function draw(now) {
    frame = requestAnimationFrame(draw)
    if (now - last < 30) return
    last = now
    const t = now / 1000
    ctx.clearRect(0,0,1680,1310)
    ctx.globalCompositeOperation = 'lighter'
    const pulse = .8 + .2 * Math.sin(t * 3)
    mist(green, 495, 540, 365, 470, -.28, .32 * pulse)
    for (let i = 0; i < 13; i++) {
      const p = (t * .47 + i / 13) % 1
      const y = 235 + (i * 197 % 583) - p * 110 + 35 * Math.sin(t * 2 + i)
      mist(green, 510 + p * 490, y, 220 + p * 95, 48 + p * 52,
        -.23 + .08 * Math.sin(t + i), .29 * Math.sin(Math.PI * p) * (1 - p))
    }
    for (const [x,y] of blades) {
      mist(frost, x + 120,y, 270, 11, -.025, .67)
      mist(frost, x + 175,y - 36, 290, 65, -.19, .32 * pulse)
      for (let i = 0; i < 8; i++) {
        const p = (t * 1.08 + i / 8) % 1
        mist(frost, x + 32 + 455 * p, y - (58 + 60 * Math.sin(i * 5)) * p,
          95 + p * 130, 18 + p * 61, -.25, .18 * (1 - p) ** 2)
      }
    }
    ctx.fillStyle = '#eaffff'
    for (const chip of chips) {
      const p = (t / chip.life + chip.phase) % 1
      const x = chip.x + chip.distance * p
      const y = chip.y - chip.height * (1 - (1 - 1.75 * p) ** 2) * pulse
      const size = chip.size * (1 - p * .55)
      ctx.globalAlpha = chip.alpha * (1 - p ** 1.5)
      const angle = chip.spin * p
      ctx.beginPath()
      ctx.moveTo(x, y)
      ctx.lineTo(x + size * (1.7 + Math.cos(angle)), y - size * (1.4 + Math.sin(angle)))
      ctx.lineTo(x + size, y + size * .5)
      ctx.fill()
    }
  }
  function update() {
    cancelAnimationFrame(frame)
    if (document.hidden || reduce.matches) return
    resize()
    frame = requestAnimationFrame(draw)
  }
  document.addEventListener('visibilitychange', update)
  reduce.addEventListener('change', update)
  update()
})()
