const scene = document.querySelector('.hero')
const tilt = document.querySelector('#tilt')
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const touch = matchMedia('(pointer: coarse)')
const layers = [
  ['.number', -2.6], ['.panel', -1], ['.light', -1],
  ['h1', .65], ['.portrait', 1.25], ['.skater', 3.2]
].map(([selector, depth]) => ({ element: scene.querySelector(selector), depth }))

scene.classList.add('loading')
for (const selector of ['.portrait', '.skater']) {
  const layer = scene.querySelector(selector)
  const image = layer.querySelector('img') || layer
  const reveal = () => layer.classList.add('ready')
  if (image.complete) reveal()
  else image.addEventListener('load', reveal, { once: true })
}

let x = 0, y = 0, targetX = 0, targetY = 0, frame = 0, last = 0
const clamp = value => Math.max(-1, Math.min(1, value))
function move(dx, dy) {
  if (reduced.matches || document.hidden) return
  targetX = clamp(dx)
  targetY = clamp(dy)
  if (!frame) {
    last = performance.now()
    frame = requestAnimationFrame(render)
  }
}

function render(time) {
  const ease = 1 - Math.exp(-Math.max(1, time - last) / 115)
  last = time
  x += (targetX - x) * ease
  y += (targetY - y) * ease
  const settled = Math.hypot(targetX - x, targetY - y) < .002
  if (settled) { x = targetX; y = targetY }
  const unit = Math.min(innerWidth, innerHeight, 1000) / 100
  for (const {element, depth} of layers) {
    element.style.translate = (x * depth * unit) + 'px ' + (y * depth * unit * .55) + 'px'
  }
  frame = settled ? 0 : requestAnimationFrame(render)
}

let origin = null
function reset() {
  origin = null
  move(0, 0)
}
window.addEventListener('pointermove', event => {
  if (event.pointerType === 'mouse') {
    move(event.clientX / innerWidth * 2 - 1, event.clientY / innerHeight * 2 - 1)
  }
})
document.documentElement.addEventListener('pointerleave', reset)
window.addEventListener('blur', reset)
window.addEventListener('resize', reset)
document.addEventListener('visibilitychange', reset)

// Project gravity onto the screen axes, relative to the initial grip.
function onTilt({beta, gamma}) {
  if (!Number.isFinite(beta) || !Number.isFinite(gamma) || document.hidden) return
  const rad = Math.PI / 180
  const horizontal = Math.cos(beta * rad) * Math.sin(gamma * rad)
  const vertical = Math.sin(beta * rad)
  if (!origin) origin = {horizontal, vertical}
  const dx = (horizontal - origin.horizontal) * 3.5
  const dy = (vertical - origin.vertical) * 3.5
  const angle = (screen.orientation?.angle ?? window.orientation ?? 0) * rad
  move(dx * Math.cos(angle) + dy * Math.sin(angle), dy * Math.cos(angle) - dx * Math.sin(angle))
}

const sensor = window.DeviceOrientationEvent
let permission = typeof sensor?.requestPermission === 'function' ? 'prompt' : 'granted'
function configure() {
  window.removeEventListener('deviceorientation', onTilt)
  origin = null
  const enabled = touch.matches && !reduced.matches && window.isSecureContext && !!sensor
  tilt.hidden = !enabled || permission !== 'prompt'
  if (enabled && permission === 'granted') window.addEventListener('deviceorientation', onTilt)
  if (reduced.matches) {
    cancelAnimationFrame(frame)
    frame = x = y = targetX = targetY = 0
    layers.forEach(({element}) => element.style.removeProperty('translate'))
  }
}
tilt.addEventListener('click', async () => {
  try { permission = await sensor.requestPermission() }
  catch { permission = 'denied' }
  configure()
})
reduced.addEventListener('change', configure)
touch.addEventListener('change', configure)
configure()
