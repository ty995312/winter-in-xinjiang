;(() => {
  'use strict'
  const room = document.getElementById('room')
  if (!room || room.querySelector('.winter-pass')) return
  const winter = document.createElement('div')
  winter.className = 'winter-window'
  winter.setAttribute('aria-hidden', 'true')
  winter.innerHTML = '<div class="window-sky"></div><div class="window-ledge"></div>'
  room.prepend(winter)
  const heading = room.querySelector('header')
  heading.insertAdjacentHTML('afterbegin','<div class="winter-year"><span>2027</span>新年特刊</div>')
  const pass=document.createElement('nav')
  pass.className='winter-pass'
  pass.setAttribute('aria-label','新年特刊')
  pass.innerHTML = `
    <a class="report-pass" href="./year/index.html" aria-label="翻开 2026 双人年报">
      <span class="report-paper">
        <b>2026</b>
        <svg class="report-flake" viewBox="-16 -16 32 32" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path id="ice-arm" d="M0-14V14M-4-10l4 4 4-4M-4 10l4-4 4 4"/>
          <use href="#ice-arm" transform="rotate(60)"/><use href="#ice-arm" transform="rotate(120)"/>
        </svg>
        双人年报
        <svg class="report-arrow" viewBox="0 0 32 20" aria-hidden="true"><path d="M1 10h29M21 2l9 8-9 8" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>
      </span>
    </a>`
  room.querySelector('#hint').before(pass)
})()
