const byId = id => document.getElementById(id)
const menu = byId('menu')
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open)
  byId('nav').classList.toggle('open', open)
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true')
document.addEventListener('click', e => { if (!menu.contains(e.target)) toggleMenu(false) })
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && byId('nav').classList.contains('open')) {
    toggleMenu(false)
    menu.focus()
  }
})

function tabs(id, names, current, show) {
  const box = byId(id)
  for (const name of names) {
    const button = document.createElement('button')
    button.textContent = name
    button.onclick = () => {
      for (const item of box.children) item.setAttribute('aria-pressed', item === button)
      show(name)
    }
    box.append(button)
  }
  box.children[names.indexOf(current)].click()
}
const home = 'Ахмат-Гранит'
const games = fixtures.map(([day, hour, city, opponent, key]) => {
  const date = new Date(day + 'T' + hour + ':00:00+03:00')
  const format = options => date.toLocaleDateString('ru-RU', { timeZone:'Europe/Moscow', ...options })
  return {date,city,opponent,hour,host:city === 'Грозный',
    month: format({month:'long'}), label:format({day:'numeric', month:'long'}),
    link:'https://rhl.fhr.ru/matchcenter/1432/' + key + '/'}
})
const logo = name => '<img width="52" height="52" alt="" src="./assets/teams/' + clubs[name] + '.png">'
function showNext() {
  const game = games.find(g => g.date > Date.now())
  const box = byId('next')
  box.hidden = !game
  if (!game) return
  const [left,right] = game.host ? [home,game.opponent] : [game.opponent,home]
  box.innerHTML = `<a class="wrap next" href="${game.link}">
    <div><small>Ближайший матч</small><strong>${game.label} · ${game.hour}:00 МСК</strong></div>
    <div class="duel">${logo(left)}<b>${left}</b><i>VS</i><b>${right}</b>${logo(right)}</div>
    <div class="venue">${game.city} <span>↗</span></div></a>`
}
showNext()
setInterval(showNext, 60000)
const months = [...new Set(games.map(g => g.month))]
tabs('months',months,games.find(g => g.date > Date.now())?.month || months.at(-1),month => {
  byId('matches').innerHTML = games.filter(g => g.month === month).map(g =>
    `<a href="${g.link}" class="game">
      <strong>${g.label}</strong><time datetime="${g.date.toISOString()}">${g.hour}:00</time>
      <span class="opponent">${logo(g.opponent)}${g.opponent}</span>
      <span class="city">${g.city}</span><small class="${g.host ? 'home' : ''}">${g.host ? 'Дома' : 'Выезд'}</small><span class="arrow">↗</span>
    </a>`).join('')
})
tabs('roles',Object.keys(squad),'Нападающие',role => {
  byId('players').innerHTML = squad[role].map(([number,name,id]) =>
    `<a href="https://rhl.fhr.ru/players/${id}/"><b>${number}</b>${name}<span class="arrow">↗</span></a>`).join('')
})
