import { C } from './model'

const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (ch) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[ch]))

const ico = (name) => `<svg class="i"><use href="#i-${name}"/></svg>`

const STEPS = [
  ['key', 'Install', 'One click from this page. Channels appear.', C.cob],
  ['plus', 'Register', 'A short form for each AI system.', C.vio],
  ['search', 'Assess', 'Every applicable law and risk tier.', C.cor],
  ['clip', 'Evidence', 'Attach proof from a button.', C.mint],
  ['bell', 'Alerts', 'Deadlines arrive in gaic-alerts.', C.sun],
  ['chart', 'Report', 'Compliance level for anyone, on demand.', C.sky],
]

const CHANNELS = {
  gchat: { general: 'Northwind Retail', gov: 'gaic governance', alerts: 'gaic alerts', reports: 'gaic reports' },
  slack: { general: 'general', gov: 'gaic-governance', alerts: 'gaic-alerts', reports: 'gaic-reports' },
  teams: { general: 'General', gov: 'GAIC Governance', alerts: 'GAIC Alerts', reports: 'GAIC Reports' },
}

const PEOPLE = { U1: ['Priya S.', 'Head of Compliance', '#e8590c', 'PS'], U2: ['Omar K.', 'HR Systems Lead', '#0ca678', 'OK'] }

export function startChatDemo(root, { region, demos, gchatIcon }) {
  const $ = (id) => root.querySelector(`#${id}`)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches
  const win = $('win')
  const feed = $('feed')
  const side = $('side')
  const typing = $('typing')
  const caret = $('caret')
  let plat = 'slack'
  let currentRegion = region
  let token = 0
  let paused = false
  let step = 0
  let started = false
  let manual = false
  let state

  $('dsteps').innerHTML = STEPS.map(([icon, title, detail, color], index) => (
    `<li><button type="button" id="ds-${index}" data-s="${index}"><span class="ic" style="background:${color}1f;color:${color}">${ico(icon)}</span><span><b>${index + 1}. ${title}</b><small>${detail}</small></span><span class="prog"></span></button></li>`
  )).join('')

  const reset = () => {
    state = {
      chans: ['general'],
      cur: 'general',
      unread: {},
      msgs: { general: [{ k: 'sys', t: 'Priya S. joined #general.' }] },
      clock: 9 * 60 + 1,
      newCh: null,
    }
    typing.textContent = ''
    draw()
  }

  const time = () => {
    state.clock += 1
    const hour = Math.floor(state.clock / 60)
    const minute = String(state.clock % 60).padStart(2, '0')
    return `${hour}:${minute}`
  }

  const md = (value) => esc(value)
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/(^|\s)_([^_]+)_(?=\s|$)/g, '$1<i>$2</i>')
    .replace(/\n/g, '<br>')

  const blocks = (res, press) => {
    const html = res.blocks.map((block) => {
      if (block.type === 'header') return `<div class="h">${md(block.text)}</div>`
      if (block.type === 'section') {
        return `<div class="sec">${md(block.text)}</div>${block.fields ? `<div class="flds">${block.fields.map((field) => `<div>${md(field)}</div>`).join('')}</div>` : ''}`
      }
      if (block.type === 'facts') return `<div class="flds">${block.items.map(([label, value]) => `<div><b>${esc(label)}</b><br>${md(value)}</div>`).join('')}</div>`
      if (block.type === 'divider') return plat === 'slack' ? '<hr>' : ''
      if (block.type === 'context') return `<div class="ctx">${md(block.text)}</div>`
      if (block.type === 'actions') {
        return `<div class="acts">${block.buttons.map((button) => `<span class="bt${button.style === 'primary' ? ' pri' : ''}${press && button.label === press ? ' press' : ''}">${esc(button.label)}</span>`).join('')}</div>`
      }
      return ''
    }).join('')
    if (plat === 'slack') return `<div class="blk">${html}</div>`
    if (plat === 'gchat') return `<div class="blk gc">${html}</div>`
    return `<div class="blk ac">${html}</div>`
  }

  const form = (spec) => {
    const box = (id, label, content) => `<div><label>${label}</label><div class="inp${spec.active === id ? ' active' : ''}">${content || '&nbsp;'}</div></div>`
    return `<div class="form"><div class="fh"><span>${plat === 'slack' ? 'iso42001ready.com · New AI system' : '🤖 Register an AI system'}</span><span style="opacity:.5">${plat === 'slack' ? '✕' : ''}</span></div><div class="fb">
      ${box('name', '🤖 System name', esc(spec.name))}
      ${box('role', '🏗️ Your role for this system', spec.role ? esc(spec.role) : '')}
      ${box('regions', '🌍 Where is it used?', spec.regions.map((item) => `<span class="tg">${esc(item)}</span>`).join(''))}
      ${box('dec', '⚖️ Does it make or influence decisions about…', spec.dec.map((item) => `<span class="tg">${esc(item)}</span>`).join(''))}
      ${box('flags', '🔎 Characteristics', spec.flags.map((item) => `<span class="tg">${esc(item)}</span>`).join(''))}
    </div><div class="ff"><span class="bt">Cancel</span><span class="bt go${spec.press ? ' press' : ''}">Assess 🚀</span></div></div>`
  }

  const evidenceForm = (spec) => {
    const box = (id, label, content) => `<div><label>${label}</label><div class="inp${spec.active === id ? ' active' : ''}">${content || '&nbsp;'}</div></div>`
    return `<div class="form"><div class="fh"><span>${plat === 'slack' ? 'iso42001ready.com · Evidence' : '🧾 Record evidence'}</span><span style="opacity:.5">${plat === 'slack' ? '✕' : ''}</span></div><div class="fb">
      ${box('control', '🧩 Which control?', spec.control ? esc(spec.control) : '')}
      ${box('status', '📍 Status', spec.status ? esc(spec.status) : '')}
      ${box('link', '🔗 Link to the proof', esc(spec.link))}
    </div><div class="ff"><span class="bt">Cancel</span><span class="bt go${spec.press ? ' press' : ''}">Save ✅</span></div></div>`
  }

  const msgHtml = (message) => {
    const anim = message._seen ? '' : ' anim'
    message._seen = true
    if (message.k === 'sys') return `<div class="sys${anim}">${md(message.t)}</div>`
    const bot = message.k === 'bot'
    const person = PEOPLE[message.u] || PEOPLE.U1
    const avatar = bot
      ? `<span class="av" style="background:#0a7d5b">${ico('shield')}</span>`
      : `<span class="av" style="background:${person[2]}">${person[3]}</span>`
    const who = bot
      ? `iso42001ready.com<span class="app">${plat === 'teams' ? 'Bot' : 'APP'}</span><small>${message.at}</small>`
      : `${esc(person[0])}<small>${message.at}</small>`
    let body = ''
    if (message.t) body += `<div>${md(message.t)}</div>`
    if (message.res) body += blocks(message.res, message.press)
    if (message.form) body += form(message.form)
    if (message.ev) body += evidenceForm(message.ev)
    return `<div class="m${anim}">${avatar}<div class="body"><div class="who">${who}</div>${body}</div></div>`
  }

  const name = (channel) => CHANNELS[plat][channel] || channel

  const draw = () => {
    win.dataset.p = plat
    $('wname').textContent = plat === 'slack' ? 'Northwind workspace' : plat === 'gchat' ? 'Northwind · Google Chat' : 'Northwind · Microsoft Teams'
    const hash = ico('hash').replace('class="i"', 'class="i" style="width:15px;height:15px"')
    side.innerHTML = `<div class="ws">${plat === 'slack' ? 'Northwind' : plat === 'gchat' ? `${gchatIcon}Chat` : 'Teams'}</div><div class="lbl">${plat === 'slack' ? 'Channels' : plat === 'gchat' ? 'Spaces' : 'Northwind Retail · channels'}</div>${
      state.chans.map((channel) => `<div class="ch${channel === state.cur ? ' on' : ''}${channel === state.newCh ? ' new' : ''}">${plat === 'slack' ? '#' : hash} ${esc(name(channel))}${state.unread[channel] ? `<span class="bdg">${state.unread[channel]}</span>` : ''}</div>`).join('')
    }`
    $('phead').textContent = (plat === 'slack' ? '# ' : '') + name(state.cur)
    feed.innerHTML = (state.msgs[state.cur] || []).map(msgHtml).join('')
    feed.scrollTop = feed.scrollHeight
    if (!typing.textContent || typing.classList.contains('ph-only')) {
      typing.className = 'ph ph-only'
      typing.textContent = plat === 'slack' ? `Message #${name(state.cur)}` : plat === 'gchat' ? `Message ${name(state.cur)}` : 'Type a message'
    }
  }

  const alive = (id) => id === token
  const sleep = async (ms, id, fast) => {
    if (fast) return
    let left = ms
    while (left > 0) {
      if (!alive(id)) throw 0
      await new Promise((resolve) => setTimeout(resolve, 50))
      if (!paused) left -= 50
    }
    if (!alive(id)) throw 0
  }
  const post = (channel, message) => {
    message.at = time()
    ;(state.msgs[channel] || (state.msgs[channel] = [])).push(message)
    if (channel !== state.cur) state.unread[channel] = (state.unread[channel] || 0) + 1
    draw()
  }
  const open = (channel) => {
    state.cur = channel
    state.unread[channel] = 0
    draw()
  }
  const type = async (text, id, fast) => {
    if (fast) return
    typing.className = 'ph t'
    caret.classList.add('on')
    typing.textContent = ''
    for (const ch of text) {
      typing.textContent += ch
      await sleep(reduce ? 0 : 34, id)
    }
    await sleep(350, id)
    caret.classList.remove('on')
    typing.textContent = ''
    typing.className = 'ph ph-only'
    draw()
  }
  const sample = () => demos[currentRegion] || demos.global
  const welcome = { text: '', blocks: [
    { type: 'section', text: '👋 **Welcome to your AI compliance hub!**\n1️⃣ Press **➕ Register AI system** and answer a few questions\n2️⃣ iso42001ready.com maps it to every applicable AI law and risk tier\n3️⃣ Press **🧾 Record evidence** to attach proof\n4️⃣ Anyone with access presses **📊 Compliance report** for the latest picture' },
    { type: 'actions', buttons: [{ label: '➕ Register AI system', style: 'primary' }, { label: '📊 Compliance report' }, { label: '📚 Regulation library' }] },
  ] }
  const reportWelcome = { text: '', blocks: [
    { type: 'section', text: '📊 Compliance reports land here. Press **📊 Compliance report** on any iso42001ready.com message for an up-to-date one.' },
    { type: 'actions', buttons: [{ label: '📊 Compliance report', style: 'primary' }] },
  ] }
  const press = async (message, label, id, fast) => {
    if (fast) return
    message.press = label
    draw()
    await sleep(650, id)
    message.press = null
    draw()
  }
  const fill = async (obj, key, value, id, fast, ms = 40) => {
    if (fast || reduce) { obj[key] = value; return }
    obj[key] = ''
    for (const ch of value) {
      obj[key] += ch
      draw()
      await sleep(ms, id)
    }
  }

  let welcomeMsg
  let reportMsg
  let assess
  const runs = [
    async (id, fast) => {
      post('general', { k: 'sys', t: plat === 'slack' ? 'Priya S. added the **iso42001ready.com** app to this workspace.' : plat === 'gchat' ? 'Priya S. added **iso42001ready.com** to this space.' : 'Priya S. added **iso42001ready.com** to the team.' })
      await sleep(900, id, fast)
      for (const channel of ['gov', 'alerts', 'reports']) {
        state.chans.push(channel)
        state.newCh = channel
        draw()
        await sleep(450, id, fast)
      }
      state.newCh = null
      post('general', { k: 'bot', t: `✅ Your AI compliance hub is ready. I created **${name('gov')}**, **${name('alerts')}** and **${name('reports')}** and invited you.` })
      reportMsg = { k: 'bot', res: reportWelcome }
      post('reports', reportMsg)
      state.unread.reports = 0
      await sleep(1300, id, fast)
      open('gov')
      welcomeMsg = { k: 'bot', res: welcome }
      post('gov', welcomeMsg)
      await sleep(1800, id, fast)
    },
    async (id, fast) => {
      if (state.cur !== 'gov') open('gov')
      await press(welcomeMsg, '➕ Register AI system', id, fast)
      const answers = sample().answers
      const spec = { name: '', role: '', regions: [], dec: [], flags: [], active: 'name', press: false }
      post('gov', { k: 'bot', form: spec })
      if (fast) {
        Object.assign(spec, { name: answers.name, role: 'We use / deploy it', regions: answers.regions, dec: [answers.decision], flags: answers.flags, active: null })
        draw()
        return
      }
      await fill(spec, 'name', answers.name, id, fast)
      spec.active = 'role'
      draw()
      await sleep(500, id)
      spec.role = 'We use / deploy it'
      draw()
      await sleep(500, id)
      spec.active = 'regions'
      for (const item of answers.regions) { spec.regions.push(item); draw(); await sleep(450, id) }
      spec.active = 'dec'
      spec.dec.push(answers.decision)
      draw()
      await sleep(600, id)
      spec.active = 'flags'
      for (const item of answers.flags) { spec.flags.push(item); draw(); await sleep(450, id) }
      spec.active = null
      draw()
      await sleep(500, id)
      spec.press = true
      draw()
      await sleep(450, id)
      spec.press = false
      draw()
      await sleep(300, id)
    },
    async (id, fast) => {
      if (state.cur !== 'gov') open('gov')
      assess = { k: 'bot', res: sample().register }
      post('gov', assess)
      await sleep(3600, id, fast)
    },
    async (id, fast) => {
      if (state.cur !== 'gov') open('gov')
      await press(assess, '🧾 Record evidence', id, fast)
      const spec = { control: '', status: '', link: '', active: 'control', press: false }
      post('gov', { k: 'bot', ev: spec })
      if (!fast) {
        await sleep(500, id)
        spec.control = '🎯 Bias & fairness testing'
        draw()
        await sleep(600, id)
        spec.active = 'status'
        draw()
        await sleep(300, id)
        spec.status = '✅ Implemented'
        draw()
        await sleep(500, id)
        spec.active = 'link'
        draw()
        await fill(spec, 'link', 'https://wiki.example.com/bias-audit-2026', id, fast, 22)
        spec.active = null
        draw()
        await sleep(400, id)
        spec.press = true
        draw()
        await sleep(450, id)
        spec.press = false
        draw()
      } else {
        Object.assign(spec, { control: '🎯 Bias & fairness testing', status: '✅ Implemented', link: 'https://wiki.example.com/bias-audit-2026', active: null })
      }
      post('gov', { k: 'bot', res: sample().evidence })
      await sleep(2200, id, fast)
    },
    async (id, fast) => {
      post('alerts', { k: 'bot', t: sample().alert })
      await sleep(1200, id, fast)
      open('alerts')
      await sleep(2600, id, fast)
    },
    async (id, fast) => {
      open('reports')
      await sleep(700, id, fast)
      await press(reportMsg, '📊 Compliance report', id, fast)
      post('reports', { k: 'sys', t: 'Priya S. asked for a compliance report.' })
      await sleep(800, id, fast)
      post('reports', { k: 'bot', res: sample().report })
      await sleep(1000, id, fast)
      post('reports', { k: 'sys', t: plat !== 'teams' ? '📎 iso42001ready.com uploaded **iso42001ready.com-compliance-report.html**' : '📎 Full report link posted for the compliance team' })
      await sleep(4200, id, fast)
    },
  ]

  const mark = (active) => {
    STEPS.forEach((_, index) => {
      const button = $(`ds-${index}`)
      button.toggleAttribute('aria-current', index === active)
      if (index === active) button.setAttribute('aria-current', 'step')
      button.classList.toggle('done', index < active)
      button.querySelector('.prog').style.width = index < active ? '100%' : '0'
    })
  }

  async function play(from) {
    const id = ++token
    reset()
    step = from
    try {
      for (let index = 0; index < from; index += 1) await runs[index](id, true)
      draw()
      for (let index = from; index < runs.length; index += 1) {
        step = index
        mark(index)
        await runs[index](id, false)
      }
      mark(runs.length)
      await sleep(1500, id)
      if (alive(id)) play(0)
    } catch (error) {
      if (error) console.error(error)
    }
  }

  const setPaused = (value) => {
    paused = value
    $('dplay').innerHTML = value ? `${ico('play')}<span>Play</span>` : `${ico('pause')}<span>Pause</span>`
  }

  $('dsteps').addEventListener('click', (event) => {
    const button = event.target.closest('button')
    if (!button) return
    setPaused(false)
    started = true
    manual = true
    play(+button.dataset.s)
  })
  $('dplay').addEventListener('click', () => {
    manual = true
    if (!started) { started = true; setPaused(false); play(0); return }
    setPaused(!paused)
  })
  root.querySelectorAll('.ptog button').forEach((button) => {
    button.addEventListener('click', () => {
      plat = button.dataset.p
      root.querySelectorAll('.ptog button').forEach((item) => item.setAttribute('aria-pressed', item === button))
      if (started) play(step)
      else draw()
    })
  })

  reset()
  let observer
  if (reduce) {
    ;(async () => {
      const id = ++token
      try { for (let index = 0; index < runs.length; index += 1) await runs[index](id, true) } catch { /* cancelled */ }
      mark(5)
    })()
    setPaused(true)
    started = true
  } else {
    observer = new IntersectionObserver((entries) => {
      const visible = entries[0].isIntersecting
      if (visible && !started) { started = true; play(0) }
      else if (started && !manual) setPaused(!visible)
    }, { threshold: 0.35 })
    observer.observe(win)
  }

  return {
    setRegion(key) {
      if (key === currentRegion) return
      currentRegion = key
      if (started && !reduce) play(step)
      else if (reduce) {
        const id = ++token
        reset()
        ;(async () => {
          try { for (let index = 0; index < runs.length; index += 1) await runs[index](id, true) } catch { /* cancelled */ }
        })()
      }
    },
    stop() {
      token += 1
      observer?.disconnect()
    },
  }
}
