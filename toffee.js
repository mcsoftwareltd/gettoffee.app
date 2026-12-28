// The sample note lives only on this page. Both views use the same text and sticker.
const preview = document.querySelector('.preview')
const input = preview.querySelector('#message')
const mirror = preview.querySelector('[data-mirror]')
const edit = preview.querySelector('.edit')
const tray = preview.querySelector('.tray')
const choices = tray.querySelectorAll('[aria-pressed]')
const noteStatus = preview.querySelector('#note-status')

function updateText() {
  mirror.textContent = input.value || input.placeholder
  // Let the browser wrap both lines without moving the caret or inserting breaks.
  const fits = node => node.scrollHeight <= node.clientHeight + 1 && node.scrollWidth <= node.clientWidth + 1
  for (const scale of [1, .92, .84, .76, .68]) {
    preview.style.setProperty('--scale', scale)
    if (fits(input) && fits(mirror)) {
      noteStatus.textContent = ''
      return
    }
  }
  noteStatus.textContent = 'Shorten your note to fit two lines.'
}

function chooseSticker(button) {
  for (const option of choices) option.setAttribute('aria-pressed', String(button === option))
  for (const sticker of preview.querySelectorAll('.sticker')) {
    sticker.src = button.querySelector('img').src
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sticker.animate([{ scale: 0.8 }, { scale: 1.12 }, { scale: 1 }], { duration: 240 })
    }
  }
}

function checkInsertion(event, text) {
  const next = input.value.slice(0, input.selectionStart) + text + input.value.slice(input.selectionEnd)
  if (next.length > input.maxLength || next.split('\n').length > 2) {
    event.preventDefault()
    const action = event.type === 'paste' ? 'Paste skipped.' : 'Limit reached.'
    noteStatus.textContent = `${action} Max ${input.maxLength} characters, 2 lines.`
  }
}

// WebKit can truncate clipboard text to maxlength before firing beforeinput.
input.addEventListener('paste', event => {
  checkInsertion(event, event.clipboardData.getData('text/plain').replace(/\r\n?/g, '\n'))
})
input.addEventListener('beforeinput', event => {
  if (event.isComposing || !event.inputType.startsWith('insert')) return
  checkInsertion(event, event.inputType === 'insertLineBreak' ? '\n' : event.data || '')
})
input.addEventListener('scroll', () => {
  mirror.scrollTop = input.scrollTop * mirror.clientHeight / input.clientHeight
})
input.addEventListener('input', updateText)
input.addEventListener('blur', updateText)
input.readOnly = false
edit.hidden = tray.hidden = false
updateText()
window.addEventListener('resize', updateText)
edit.addEventListener('click', () => {
  input.focus()
  input.select()
})
for (const choice of choices) choice.addEventListener('click', () => chooseSticker(choice))
tray.querySelector('.reset').addEventListener('click', () => {
  input.value = input.defaultValue
  updateText()
  chooseSticker(choices[0])
})

const android = document.querySelector('#android-sheet')
if (android?.showModal) {
  const signup = android.querySelector('form')
  const email = signup.querySelector('input')
  const feedback = android.querySelector('[role=status]')
  let trigger
  for (const fallback of document.querySelectorAll('.android-fallback')) fallback.hidden = true
  for (const button of document.querySelectorAll('[aria-controls="android-sheet"]')) {
    button.hidden = false
    button.addEventListener('click', () => {
      trigger = button
      android.showModal()
    })
  }
  android.querySelector('.close').addEventListener('click', () => android.close())
  android.addEventListener('click', event => {
    if (event.target === android) android.close()
  })
  android.addEventListener('close', () => {
    if (!android.open) trigger.focus({ preventScroll: true })
  })
  // Native modal focus makes the page inert. Wrap at the edges before Tab reaches browser chrome.
  android.addEventListener('keydown', event => {
    if (event.key !== 'Tab' || event.altKey || event.ctrlKey || event.metaKey) return
    const first = android.querySelector('.close')
    const last = signup.hidden ? android.querySelector('a') : signup.querySelector('button')
    if (event.shiftKey && (event.target === first || event.target.id === 'android-title')) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && (event.target === last || event.target === feedback)) {
      event.preventDefault()
      first.focus()
    }
  })
  signup.addEventListener('submit', async event => {
    event.preventDefault()
    if (email.readOnly) return
    email.readOnly = true
    const button = signup.querySelector('button')
    button.setAttribute('aria-disabled', 'true')
    feedback.textContent = 'Saving...'
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 15000)
    try {
      const response = await fetch(signup.action, {
        method: 'POST', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.value.trim() }), signal: controller.signal
      })
      if (response.status === 204) {
        signup.reset()
        signup.hidden = true
        feedback.textContent = 'You are on the list. We will send one email at launch.'
        if (android.open) feedback.focus()
      } else if (response.status === 400) {
        feedback.textContent = 'Check your email address and try again.'
        if (android.open) email.focus()
      } else if (response.status === 429) {
        feedback.textContent = 'Too many attempts. Please try again in a minute.'
      } else {
        throw new Error()
      }
    } catch {
      feedback.textContent = 'We could not save your email. Please try again later.'
    } finally {
      clearTimeout(timeout)
      email.readOnly = false
      button.removeAttribute('aria-disabled')
    }
  })
}

// Keep the built-in samples and their credits together when Studio has no features.
const showcase = document.querySelector('#stickers figure')
const samples = showcase.querySelector('.packs')
const credits = showcase.querySelector('figcaption')

function artistPack(pack) {
  if (!pack || ![pack.title, pack.artist, pack.website, pack.image].every(s => typeof s === 'string' && s.trim())) return
  if (!/^\/api\/v1\/landing-packs\/[a-f0-9]{32}\.png$/.test(pack.image)) return
  let website
  try {
    website = new URL(pack.website)
  } catch {
    return
  }
  if (website.protocol !== 'https:' || website.username || website.password) return

  const row = document.createElement('li')
  const image = new Image(512, 512)
  image.alt = ''
  image.loading = 'lazy'
  image.crossOrigin = 'anonymous'
  image.referrerPolicy = 'no-referrer'
  image.src = new URL(pack.image, showcase.dataset.feed)
  const credit = document.createElement('a')
  credit.href = website
  credit.rel = 'noreferrer'
  credit.textContent = pack.artist
  const label = document.createElement('div')
  label.append(pack.title, document.createElement('br'), credit)
  row.append(image, label)
  return row
}

async function showArtistPacks() {
  const list = samples.cloneNode(false)
  list.classList.add('artist-packs')
  try {
    const response = await fetch(showcase.dataset.feed, {
      credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', redirect: 'error'
    })
    if (!response.ok) return
    const data = await response.json()
    if (data?.version !== 1 || !Array.isArray(data.packs)) return
    for (const pack of data.packs) {
      const row = artistPack(pack)
      if (row) list.append(row)
    }
  } catch {
    return
  }
  if (!list.childElementCount) return
  list.addEventListener('error', event => {
    event.target.closest('li').remove()
    if (list.isConnected && !list.childElementCount) {
      list.replaceWith(samples)
      credits.hidden = false
    }
  }, true)
  samples.replaceWith(list)
  credits.hidden = true
}
showArtistPacks()

// Keep existing links to the free plan FAQ working.
function revealFreePlan() {
  if (location.hash === '#free') document.querySelector('#free').open = true
}
window.addEventListener('hashchange', revealFreePlan)
revealFreePlan()

const demo = document.querySelector('#demo')
const video = demo.querySelector('video')
if (demo.showModal) {
  const fallback = demo.querySelector('.playback-error')
  function showPlaybackError() {
    video.hidden = true
    fallback.hidden = false
    if (demo.open) fallback.querySelector('button').focus()
  }
  function playDemo() {
    // When autoplay is blocked, the native play button still works.
    video.play().catch(error => {
      if (error.name !== 'NotAllowedError' && error.name !== 'AbortError') showPlaybackError()
    })
  }
  video.addEventListener('error', showPlaybackError)
  fallback.querySelector('button').addEventListener('click', () => {
    fallback.hidden = true
    video.hidden = false
    video.focus()
    video.load()
    playDemo()
  })
  document.querySelector('.watch').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    demo.showModal()
    if (!video.hidden) playDemo()
  })
  demo.addEventListener('close', () => video.pause())
  demo.addEventListener('click', event => {
    if (event.target === demo) demo.close()
  })
}

// Load Google only after opt in, and only on the public landing page.
const analytics = document.querySelector('#analytics')
if (analytics && location.origin === 'https://gettoffee.app') {
  const id = analytics.dataset.id
  const disableFlag = `ga-disable-${id}`
  const settings = document.querySelector('#cookie-settings')
  const lifetime = 180 * 24 * 60 * 60
  const choice = document.cookie.match(/(?:^|;\s*)toffee_analytics=(allow|decline)(?:;|$)/)?.[1]

  function startAnalytics() {
    window[disableFlag] = false
    if (window.gtag) return
    window.dataLayer = []
    window.gtag = function () { window.dataLayer.push(arguments) }
    gtag('consent', 'default', {
      analytics_storage: 'granted',
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied'
    })
    gtag('js', new Date())
    gtag('config', id, {
      page_location: document.querySelector('link[rel=canonical]').href,
      page_referrer: '',
      cookie_domain: 'none',
      cookie_expires: lifetime,
      cookie_update: false,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    })
    const tag = document.createElement('script')
    tag.async = true
    tag.src = `https://www.googletagmanager.com/gtag/js?id=${id}`
    document.head.append(tag)

    for (const link of document.querySelectorAll('[data-beta-invite]')) {
      link.addEventListener('click', () => {
        if (!window[disableFlag]) gtag('event', 'beta_invite_click')
      })
    }
  }

  settings.hidden = false
  settings.addEventListener('click', () => {
    analytics.hidden = false
    analytics.querySelector('button').focus()
  })
  for (const button of analytics.querySelectorAll('button')) {
    button.addEventListener('click', () => {
      document.cookie = `toffee_analytics=${button.value}; Max-Age=${lifetime}; Path=/; Secure; SameSite=Lax`
      analytics.hidden = true
      if (button.value === 'allow') {
        startAnalytics()
      } else {
        window[disableFlag] = true
        for (const name of ['_ga', `_ga_${id.slice(2)}`]) {
          document.cookie = `${name}=; Max-Age=0; Path=/; Secure`
        }
      }
    })
  }
  if (choice === 'allow') startAnalytics()
  analytics.hidden = Boolean(choice)
}
