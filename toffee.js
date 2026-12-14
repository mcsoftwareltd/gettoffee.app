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
    if (fits(input) && fits(mirror)) break
  }
  const left = input.maxLength - input.value.length
  if (!fits(input) || !fits(mirror)) noteStatus.textContent = 'Shorten your note to fit two lines.'
  else if (!left) noteStatus.textContent = `Two lines max. ${input.maxLength}-character limit reached.`
  else noteStatus.textContent = document.activeElement === input
    ? `Two lines max. ${left} character${left === 1 ? '' : 's'} left.`
    : ''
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
input.addEventListener('focus', updateText)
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

// Only the two example Home Screens change. The brand and site icon stay on Sticky Curl.
const iconChoices = document.querySelectorAll('.icon-options button')
const iconSample = document.querySelector('.icon-sample .app-icon')
const iconCaption = document.querySelector('.icon-caption')
document.querySelector('.try-icon').hidden = false
for (const button of iconChoices) {
  button.disabled = false
  button.addEventListener('click', () => {
    for (const option of iconChoices) option.setAttribute('aria-pressed', String(option === button))
    const source = button.querySelector('img').getAttribute('src')
    iconSample.src = source
    preview.querySelector('[data-home-icon]').setAttribute('href', source)
    iconCaption.querySelector('strong').textContent = button.getAttribute('aria-label')
    iconCaption.querySelector('span').textContent = button.dataset.detail
  })
}

// Open the answer before the browser scrolls, even on a second visit to the same hash.
const free = document.querySelector('#free')
document.querySelector('a[href="#free"]').addEventListener('click', () => { free.open = true })
function revealFreePlan() {
  if (location.hash === '#free') free.open = true
}
window.addEventListener('hashchange', revealFreePlan)
revealFreePlan()

const demo = document.querySelector('dialog')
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
