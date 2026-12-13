// The sample note lives only on this page. Both views use the same text and sticker.
const preview = document.querySelector('.preview')
const input = preview.querySelector('#message')
const mirror = preview.querySelector('[data-mirror]')
const edit = preview.querySelector('.edit')
const tray = preview.querySelector('.tray')
const choices = tray.querySelectorAll('[aria-pressed]')

function updateText() {
  mirror.textContent = input.value || input.placeholder
  // Fit using the actual rendered font, including wide characters and emoji.
  preview.style.setProperty('--scale', 1)
  const scale = Math.min(input.clientWidth / input.scrollWidth, mirror.clientWidth / mirror.scrollWidth)
  if (scale < 1) preview.style.setProperty('--scale', scale * 0.96)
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

input.addEventListener('input', () => {
  // Keep pasted paragraphs to the same two lines as the Home Screen widget.
  const [first, ...rest] = input.value.split('\n')
  if (rest.length > 1) input.value = first + '\n' + rest.join(' ')
  updateText()
})
input.readOnly = false
edit.hidden = tray.hidden = preview.querySelector('.hint').hidden = false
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

const demo = document.querySelector('dialog')
const video = demo.querySelector('video')
if (demo.showModal) {
  document.querySelector('.watch').addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    demo.showModal()
    video.play().catch(() => { /* Native controls remain available. */ })
  })
  demo.addEventListener('close', () => video.pause())
  demo.addEventListener('click', event => {
    if (event.target === demo) demo.close()
  })
}
