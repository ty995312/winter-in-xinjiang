(() => {
  'use strict'
  const $ = id => document.getElementById(id)
  const room = $('room'), rack = $('rack'), shade = $('shade')
  const inspect = $('inspect'), cover = $('openCover'), read = $('openBook')
  const prev = $('previous'), next = $('following'), back = $('putBack')
  const hand = $('inHand'), girl = $('girl'), boy = $('boy')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const all = Array.from(rack.querySelectorAll('.slot'))
  const clamp = n => Math.min(1, Math.max(0, n))
  const mix = (a, b, t) => a + (b-a)*t
  const smooth = (a,b,t) => {
    const v = clamp((t-a)/(b-a))
    return v*v*(3-2*v)
  }
  const wrap = i => (i+all.length)%all.length
  const title = i => all[i].getAttribute('aria-label')
  const indexOf = id => all.findIndex(a => a.id === id)
  const markKey = 'memory-shelf.last-book'
  const ribbon=$('bookmark'), peek=$('peek'), place=$('place'), restart=$('restart'), light=$('light')
  const scenes=['lake','coast','home','bedtime','move-in']
  const volumes = {
    food:{first:'#1',count:40,unit:'组',valid:/^#\d{1,3}(-\d{1,2})?$/},
    winter:{first:'#intro',count:13,unit:'幅',valid:/^#(intro|[1-9]|1[0-3]|snowman|sayram)$/},
    story:{first:'',count:140,unit:'页',valid:/^#\d{1,3}$/},
    journal:{first:'#day-1',count:31,unit:'篇',valid:/^#day-([1-9]|[12]\d|3[01])$/},
    popup:{first:'#lake',count:scenes.length,unit:'幕',valid:/^#(lake|coast|home|bedtime|move-in)$/}
  }
  const getStored=key=>{try{return localStorage.getItem(key)}catch{return null}}
  const store=(key,value)=>{try{localStorage.setItem(key,value)}catch{}}
  function progress(i) {
    const id=all[i]?.id
    if (!id) return null
    try {
      const p=JSON.parse(getStored('memory-shelf.progress.'+id))
      if (!p || typeof p.hash!=='string' || !volumes[id].valid.test(p.hash)) return null
      if(typeof p.title!=='string'||typeof p.label!=='string')return null
      return p
    }catch{return null}
  }
  function surprise(i) {
    const id=all[i].id, volume=volumes[id]
    const n=id==='story'?2*(1+Math.floor(Math.random()*volume.count/2)):1+Math.floor(Math.random()*volume.count)
    const hash=id==='journal'?'day-'+n:id==='popup'?scenes[n-1]:id==='winter'&&n===8?'snowman':n
    return {hash:'#'+hash,label:'第 '+n+' '+volume.unit}
  }
  // The time of day only affects the scenery. The letter still checks server time.
  let override='',period
  function daylight(){
    const date=new Date(Date.now()+8*3600000)
    const hour=date.getUTCHours(),month=date.getUTCMonth()
    period=hour<6||hour>=20?'night':hour<11?'morning':hour<17?'day':'sunset'
    const current=room.dataset.light=override||period
    const night=current==='night'
    room.dataset.season=['winter','spring','summer','autumn'][Math.floor((month+1)%12/3)]
    light.title=override?'恢复北京时间的灯光':night?'换成日光':'点亮夜灯'
    light.setAttribute('aria-label',light.title)
    light.setAttribute('aria-pressed',String(!!override))
    light.hidden=false
    const until=Date.parse('2027-01-01T00:00:00+08:00')-Date.now()
    room.classList.toggle('new-year-eve',until>0 && until<=86400000)
  }
  daylight()
  setInterval(daylight,60000)
  light.onclick=()=>{
    if(state!=='shelf')return
    override=override?'':period==='night'?'day':'night'
    daylight()
    $('announce').textContent=override?(override==='night'?'夜灯亮了':'换成日光'):'已跟随北京时间'
  }
  let pendingPage, holdTimer, hideTimer, longHold=false
  let last = -1, active = -1, amount = 0, state = 'shelf'
  let frame = 0, trial = null, returnFocus = null, leavingFor = -1
  let geometry, nextTap = null, lastDrag = -Infinity, suppressUntil = -Infinity
  let offset = {pitch:0, yaw:0, swipe:0}
  const books = all.map((link,i) => {
    const model = $('binding').content.cloneNode(true)
    const get = cls => model.querySelector('.'+cls)
    const parts = {link, solid:get('solid'), mount:get('mount'), shadow:get('slot-shadow'), cast:get('cast')}
    get('gold').textContent = title(i)
    get('board').append(link.querySelector('.jacket'))
    if(link.id==='journal')get('spine').append(...link.querySelectorAll('.moon,.vignette'))
    link.append(model)
    link.draggable = false
    return parts
  })
  boy.hidden = girl.hidden = false
  for (let n=0;n<23;n++) {
    const fleck = document.createElement('i')
    const size = 1+Math.random()*2.5
    Object.assign(fleck.style,{
      width:size+'px',height:size+'px',left:(Math.random()*97)+'%',
      top:(Math.random()*72+5)+'%',animationDelay:(-13*Math.random())+'s',
      animationDuration:(7+Math.random()*8)+'s'
    })
    room.querySelector('.sun').append(fleck)
  }
  function setMode(name) {
    room.dataset.mode = state = name
    light.inert=name!=='shelf'
    if(name!=='shelf')clearPeek()
  }
  function clearPeek(){
    clearTimeout(holdTimer)
    clearTimeout(hideTimer)
    peek.hidden=true
    ribbon.setAttribute('aria-expanded','false')
  }
  function previewMark(){
    clearTimeout(hideTimer)
    const p=progress(last)
    if(state!=='shelf'||!p)return
    $('miniTitle').textContent=p.title||title(last)
    $('miniPage').textContent=title(last)+' · '+p.label
    $('mini').src=typeof p.thumb==='string' && /^media\/[a-z0-9-]+\.webp$/i.test(p.thumb)
      ?new URL(p.thumb,all[last].href).href:all[last].querySelector('.jacket img').src
    peek.hidden=false
    ribbon.setAttribute('aria-expanded','true')
  }
  function positionRibbon(){
    if(last<0)return
    const link=all[last]
    ribbon.style.left=(link.offsetLeft+link.offsetWidth/2)+'px'
    ribbon.style.setProperty('--size',link.offsetHeight+'px')
  }
  function displayNewPages(){
    for(const link of all){
      const prior=Number(getStored('memory-shelf.edition.'+link.id))
      const fresh=prior>0&&prior<volumes[link.id].count
      link.classList.toggle('fresh',fresh)
      if(fresh)link.setAttribute('aria-description','这本书有新内容')
      else if(link.id==='journal')link.setAttribute('aria-description','回忆故事录 · 第二册')
      else link.removeAttribute('aria-description')
    }
  }
  function bookmark(i) {
    if (i<0) return
    last = i
    all.forEach((a,j) => a.classList.toggle('marked',j === last))
    const p=progress(i)
    boy.dataset.tip = p?'我帮你夹好了':'上次那一本'
    boy.setAttribute('aria-label',p?'接着读《'+title(i)+'》'+p.label:'拿出上次看的《'+title(i)+'》')
    store(markKey,all[i].id)
    ribbon.hidden=false
    positionRibbon()
    ribbon.setAttribute('aria-label','拿出上次看的《'+title(i)+'》')
    if(p){
      ribbon.setAttribute('aria-label','继续《'+title(i)+'》'+p.label+'，长按预览')
      $('hintText').textContent='点书脊选书，长按红书签预览'
    }
    displayNewPages()
  }
  bookmark(indexOf(getStored(markKey)))

  function measure() {
    positionRibbon()
    const bounds = el => {
      const {left, top, width:w, height:h} = el.getBoundingClientRect()
      return {x:left+w/2, y:top+h/2, w, h}
    }
    geometry = {
      slots:all.map(bounds), target:bounds(hand),
      perched:matchMedia('(max-aspect-ratio: 19/20)').matches,
      viewport:room.clientWidth
    }
  }

  // Project the eight corners of the binding, without forcing a layout read in
  // the animation loop. On a phone the two outer books need room to turn.
  function keepInFrame(center, h, w, scale, yaw, pitch, roll, inset) {
    const limit = geometry.viewport
    if (Math.min(center,limit-center)>h*scale*.6) return center
    const rad=Math.PI/180
    const cy=Math.cos(yaw*rad), sy=Math.sin(yaw*rad)
    const cx=Math.cos(pitch*rad), sx=Math.sin(pitch*rad)
    const cz=Math.cos(roll*rad), sz=Math.sin(roll*rad)
    const lens=4.5*h
    let left=0, right=0
    for (const u of [-h*.375,h*.375]) for (const v of [-h/2,h/2]) for (const z of [-w/2,w/2]) {
      const a=cy*u+sy*z, b=cy*z-sy*u
      const edge=(cz*a-sz*(cx*v-sx*b))*scale*lens/(lens+inset-sx*v-cx*b)
      left=Math.min(left,edge)
      right=Math.max(right,edge)
    }
    const gap=Math.min(limit*.03,(limit+left-right)/2)
    return Math.max(gap-left,Math.min(center,limit-gap-right))
  }
  function stepAside(p) {
    if (active!==0 && active!==all.length-1) return
    const figure=active===0?girl:boy
    if (!geometry.perched) {
      figure.style.removeProperty('transform')
      return
    }
    const t=smooth(.01,.4,p)
    const start=geometry.slots[active], neighbor=geometry.slots[active===0?1:all.length-2]
    const hop=Math.sin(Math.PI*t)
    const y=(start.h-neighbor.h)*t-hop*start.h*.102
    const x=(neighbor.x-start.x)*t
    figure.style.transform='translate('+x+'px,'+y+'px) rotate('+(hop*(active?8:-8))+'deg)'
  }

  // One continuous pose is shared by drawing, scrubbing, switching and returning.
  // Let the spine clear its two neighbours before rotating the front toward us.
  function draw(p, tiltX=0, tiltY=0, swipe=0) {
    if (active < 0) return
    amount = clamp(p)
    offset = {pitch:tiltX, yaw:tiltY, swipe}
    const {solid,mount,shadow,cast} = books[active]
    const start = geometry.slots[active], end = geometry.target
    const {h,w} = start
    const slide = smooth(.015,.38,p), turn = smooth(.26,.94,p)
    const move = smooth(.29,.96,p), forward = smooth(.015,.44,p)
    const arc = Math.sin(Math.PI*smooth(.04,.93,p))
    const lean = Math.sin(Math.PI*smooth(0,.79,p))
    const side = active < all.length/2 ? -1 : 1
    const center = mix(start.x,end.x,move) + h*.018*side*arc + swipe
    const y = (end.y-start.y)*move + h*(.109*slide*(1-move) - .036*smooth(0,.12,p)*(1-slide))
    const scale = mix(1+.115*forward, end.h/h, smooth(.37,.99,p))
    const yaw = 90-9*slide-81*turn+tiltY
    const pitch = -18*lean + tiltX
    const roll = side*(3.8*arc + .9*lean)
    const inset = mix(h*.375, w/2,turn)
    const x = keepInFrame(center,h,w,scale,yaw,pitch,roll,inset) - start.x
    stepAside(p)
    solid.style.transform = 'translateX(-50%) translate('+x+'px,'+y+'px) scale('+scale+') '+
       'perspective('+(4.5*h)+'px) translateZ(-'+inset+'px) rotateZ('+roll+'deg) rotateX('+pitch+'deg) rotateY('+yaw+'deg)'
    solid.style.setProperty('--light',clamp(p*.77-tiltY*.062)*100+'%')
    shadow.style.opacity = 1-smooth(0,.37,p)
    cast.style.opacity = .86*smooth(.015,.43,p)
    cast.style.width = mix(w,h*.74,turn)+'px'
    cast.style.transform = 'translate(-50%,-50%) translate('+x+'px,'+y+'px) scale('+scale+') rotate('+roll+'deg)'
    mount.style.removeProperty('--shift')
    const space = h*.019*smooth(.0,.23,p)*(1-smooth(.48,.91,p))
    books.forEach((b,i) => {
      if (active!==i) b.mount.style.setProperty('--shift',(i<active?-space:space)+'px')
    })
    shade.style.opacity = smooth(.21,.88,p)
  }

  function run(ms, paint, done) {
    cancelAnimationFrame(frame)
    if (reduced.matches || ms < 1) {
      paint(1)
      done?.()
      return
    }
    const start = performance.now()
    function step(now) {
      const t = clamp((now-start)/ms)
      paint(t)
      if (t<1) frame = requestAnimationFrame(step)
      else { frame = 0; done?.() }
    }
    frame = requestAnimationFrame(step)
  }
  function travel(to, ms, done) {
    const from = amount, start = offset
    const duration = ms * Math.pow(Math.abs(to-from),.8)
    run(duration,t=>{
      const decay = 1-smooth(0,.44,t)
      draw(mix(from,to,t),start.pitch*decay,start.yaw*decay,start.swipe*decay)
    },done)
  }
  function levelCover() {
    const start=offset
    run(175,t=>{
      const left=(1-t)**3
      draw(1,start.pitch*left,start.yaw*left,start.swipe*left)
    })
  }

  function select(i) {
    measure()
    active = i
    all.forEach(link => link.classList.remove('raise'))
    all[i].classList.add('picked')
    books[i].solid.style.willChange = 'transform'
    draw(0)
  }
  function release() {
    if(active<0) return
    const {solid,link,cast} = books[active]
    link.classList.remove('picked')
    solid.removeAttribute('style')
    boy.style.removeProperty('transform')
    girl.style.removeProperty('transform')
    cast.removeAttribute('style')
    books.forEach(b=>b.mount.style.removeProperty('--shift'))
    active = -1
    pendingPage=null
    amount = 0
    shade.style.opacity = 0
  }
  function hidePanel() {
    if (inspect.contains(document.activeElement)) document.activeElement.blur()
    inspect.classList.remove('peeling')
    inspect.classList.add('off')
    inspect.inert = true
    inspect.setAttribute('aria-hidden','true')
    rack.inert = false
  }
  function showPanel(focus='openCover') {
    setMode('preview')
    const name = '《'+title(active)+'》'
    const p=pendingPage||progress(active), url=all[active].href
    read.href = cover.href = url+(p?.hash||'')
    restart.href=url+volumes[all[active].id].first
    restart.hidden=!p||p.hash===volumes[all[active].id].first
    place.hidden=!p
    place.textContent=p?(pendingPage?'纸飞机选了':'上次读到')+' · '+p.label:''
    read.querySelector('span').textContent=p?(pendingPage?'翻到这页':'接着读'):'翻开看看'
    cover.setAttribute('aria-label',read.querySelector('span').textContent+name+(p?p.label:''))
    inspect.setAttribute('aria-label',name+'的封面')
    prev.setAttribute('aria-label','上一本，'+title(wrap(active-1)))
    next.setAttribute('aria-label','下一本，'+title(wrap(active+1)))
    inspect.classList.remove('off')
    inspect.inert = false
    inspect.removeAttribute('aria-hidden')
    rack.inert = true
    $('selection').textContent = name+place.textContent
    $(focus).focus({preventScroll:true})
  }
  function take(i, trigger = all[i]) {
    if (state !== 'shelf' && state !== 'drag' && state !== 'choosing') return
    if (active === -1) {
      returnFocus = trigger
      select(i)
    }
    setMode('taking')
    travel(1,785,showPanel)
  }
  function returnToShelf(focus=true, ms=650) {
    if (active<0) return
    const origin = returnFocus || all[active]
    hidePanel()
    setMode('returning')
    travel(0,ms,() => {
      release()
      setMode('shelf')
      if (focus) origin.focus({preventScroll:true})
      returnFocus = null
    })
  }
  function browse(diff) {
    if (state!=='preview') return
    const i = wrap(active+diff)
    const again = document.activeElement === prev || document.activeElement === next
    hidePanel()
    setMode('swapping')
    travel(0,415,()=>{
      release()
      select(i)
      returnFocus = all[i]
      travel(1,505,()=>showPanel(again ? diff>0?'following':'previous' : 'openCover'))
    })
  }
  function openReader(url=read.href) {
    if (state !== 'preview' || trial) return
    leavingFor = active
    bookmark(active)
    store('memory-shelf.edition.'+all[active].id,volumes[all[active].id].count)
    hidePanel()
    setMode('opening')
    draw(1)
    const {solid} = books[active]
    const base = solid.style.transform
    const {w,h,y} = geometry.target
    const rise=(room.clientHeight/2-y)/h
    run(430, t => {
      const v = smooth(0,1,t)
      const open = smooth(.45,1,v)
      const scale = Math.min(1-.053*Math.sin(Math.PI*v),geometry.viewport*.92/(w*(1+open)))
      solid.style.setProperty('--hinge',(-157*v)+'deg')
      solid.style.transform = base+' translate('+(47*open*scale)+'%,'+(rise*smooth(0,.69,v)*100)+'%) scale('+scale+')'
      shade.style.backgroundColor = 'rgba(255,246,223,'+v*.56+')'
    },()=>location.assign(url))
  }

  function resume(trigger){
    const p=progress(last)
    if(!p || !['shelf','choosing'].includes(state) || trial)return
    returnFocus=trigger
    select(last)
    setMode('taking')
    travel(1,390,()=>{
      setMode('preview')
      openReader(all[last].href+p.hash)
    })
  }
  ribbon.addEventListener('contextmenu',e=>e.preventDefault())
  ribbon.onpointerdown=e=>{
    if(!e.isPrimary || e.button!==0)return
    longHold=false
    ribbon.setPointerCapture(e.pointerId)
    holdTimer=setTimeout(()=>{longHold=true;previewMark()},430)
  }
  ribbon.onpointerup=()=>clearTimeout(holdTimer)
  ribbon.onpointercancel=clearPeek
  ribbon.onfocus=()=>{if(ribbon.matches(':focus-visible'))previewMark()}
  ribbon.onpointerenter=e=>{if(e.pointerType==='mouse')previewMark()}
  ribbon.onpointerleave=e=>{
    if(e.pointerType==='mouse'&&!longHold)hideTimer=setTimeout(clearPeek,500)
  }
  peek.onpointerenter=()=>clearTimeout(hideTimer)
  peek.onpointerleave=e=>{if(e.pointerType==='mouse')clearPeek()}
  ribbon.onblur=e=>{if(e.relatedTarget!==peek)clearPeek()}
  ribbon.onclick=e=>{
    if(!progress(last)){take(last,ribbon);return}
    if(longHold && e.detail){longHold=false;return}
    resume(ribbon)
  }
  peek.onclick=()=>resume(ribbon)
  document.addEventListener('pointerdown',e=>{
    if(!peek.contains(e.target)&&!ribbon.contains(e.target))clearPeek()
  },true)
  // The companions offer shortcuts without hiding any spines.
  function choose(sender) {
    if (state!=='shelf' || trial) return
    const random = sender === girl
    const remaining = all.map((_,i)=>i).filter(i=>i!==last)
    const i = random ? remaining[Math.floor(Math.random()*remaining.length)] : (last<0?2:last)
    const icon = random ? $('plane') : $('spark')
    const flight = $('flight')
    setMode('choosing')
    sender.classList.add('sending')
    const mark = sender.getBoundingClientRect(), target = all[i].getBoundingClientRect()
    const x0 = mark.left+mark.width*(random ? .81 : .38), y0 = mark.top+mark.height*(random ? .28 : .64)
    const x1 = target.left+target.width/2, y1 = target.top+target.height*.108
    const xMid = mix(x0,x1,.53), yMid = Math.max(6,Math.min(y0,y1)-target.height*.36)
    const trace = $('trail')
    const scale = Math.min(1.32,Math.max(.48,mark.height/220))
    $('plane').style.display = random?'':'none'
    $('spark').style.display = random?'none':''
    flight.removeAttribute('hidden')
    const trail = []
    run(random?810:600,t=>{
      const progress = t*(1.7-.7*t)
      const x = mix(mix(x0,xMid,progress),mix(xMid,x1,progress),progress)
      const y = mix(mix(y0,yMid,progress),mix(yMid,y1,progress),progress)
      const angle = Math.atan2(mix(yMid-y0,y1-yMid,progress),mix(xMid-x0,x1-xMid,progress))*180/Math.PI
      trail.push(x+','+y)
      trace.setAttribute('d','M'+trail.join(' L'))
      icon.setAttribute('transform','translate('+x+' '+y+') rotate('+(random?angle:150*t)+') scale('+scale*Math.min(1,t*6+.15,6*(1-t))+')')
      trace.style.opacity = 1-smooth(.63,1,t)
    },()=>{
      sender.classList.remove('sending')
      flight.setAttribute('hidden','')
      if(!random&&progress(i)){resume(sender);return}
      if(random)pendingPage=surprise(i)
      take(i,sender)
    })
  }

  // Use native clicks for simple taps and keyboard activation. Only a drag captures
  // the pointer, and a cancelled gesture always rolls back to its starting state.
  function begin(e,i) {
    if (!e.isPrimary || e.button!==0 || e.ctrlKey || e.shiftKey || e.metaKey || e.altKey || trial) return
    if (i>=0 ? state!=='shelf' : state!=='preview') return
    if (i<0) cancelAnimationFrame(frame)
    trial = {id:e.pointerId,x:e.clientX,y:e.clientY,elem:e.currentTarget,i,kind:null}
  }
  function follow(e) {
    if (!trial || trial.id!==e.pointerId) return
    const dx = e.clientX-trial.x, dy = e.clientY-trial.y
    if (!trial.kind) {
      if (Math.hypot(dx,dy)<7) return
      trial.elem.setPointerCapture(e.pointerId)
      if (trial.i>=0) {
        trial.kind = 'pull'
        returnFocus = trial.elem
        select(trial.i)
        setMode('drag')
      } else {
        trial.kind = Math.abs(dx)>Math.abs(dy) ? 'flip' : 'put'
      }
    }
    if (reduced.matches) return
    const height = geometry.slots[active].h
    if (trial.kind==='pull') {
      draw(clamp(dy/(height*.48)))
    } else if (trial.kind==='put') {
      inspect.classList.toggle('peeling',dy>14)
      draw(1-clamp(dy/(geometry.target.h*.44)))
    } else {
      const shift=Math.tanh(dx/geometry.target.w*2)
      draw(1,0,shift*13,shift*geometry.target.w*.16)
    }
  }
  function finish(e, cancelled=false) {
    if (!trial || trial.id!==e.pointerId) return
    const {i,kind,x,y} = trial
    trial = null
    if (!kind) return
    const dx=e.clientX-x, dy=e.clientY-y
    lastDrag = performance.now()
    suppressUntil = lastDrag+370
    if (kind==='pull') {
      if (!cancelled && dy>Math.max(22,geometry.slots[i].h*.128)) take(i)
      else returnToShelf(false,520)
    } else if (kind==='put') {
      inspect.classList.remove('peeling')
      if (!cancelled && dy>Math.max(28,geometry.target.h*.122)) returnToShelf()
      else travel(1,430)
    } else {
      if (!cancelled && Math.abs(dx)>Math.max(26,geometry.target.w*.13)) browse(dx<0 ? 1 : -1)
      else levelCover()
    }
  }
  // Some touch browsers withhold the first synthetic click when a finger goes
  // down again immediately after a drag. Complete that tap on release, exactly once.
  document.addEventListener('pointerdown',e=>{
    suppressUntil = -Infinity
    nextTap = null
    if (!e.isPrimary || e.pointerType!=='touch' || performance.now()-lastDrag>400) return
    const target = e.target===inspect ? inspect : e.target.closest('a,button')
    if (target) nextTap={id:e.pointerId,x:e.clientX,y:e.clientY,target}
  },true)
  document.addEventListener('pointermove',follow)
  document.addEventListener('pointerup',e=>{
    const tap=nextTap, moved=trial?.kind
    nextTap=null
    finish(e)
    if (tap && !moved && tap.id===e.pointerId && Math.hypot(tap.x-e.clientX,tap.y-e.clientY)<7) {
      suppressUntil=performance.now()+370
      tap.target.click()
    }
  })
  document.addEventListener('pointercancel',e=>finish(e,true))
  document.addEventListener('lostpointercapture',e=>finish(e,true))
  document.addEventListener('click',e=>{
    if (e.detail>0 && performance.now()<suppressUntil) {
      e.preventDefault()
      e.stopPropagation()
    }
  },true)
  const modified = e => e.metaKey || e.ctrlKey || e.shiftKey || e.altKey
  all.forEach((link,i)=>{
    link.addEventListener('pointerdown',e=>begin(e,i))
    link.addEventListener('click',e=>{
      if (modified(e)) return
      e.preventDefault()
      if(state==='shelf') take(i)
    })
    link.addEventListener('dragstart',e=>e.preventDefault())
    link.addEventListener('pointerenter',e=>{
      if (e.pointerType==='mouse' && state==='shelf' && !trial) link.classList.add('raise')
    })
    link.addEventListener('pointerleave',()=>link.classList.remove('raise'))
  })
  cover.draggable=false
  cover.addEventListener('pointerdown',e=>begin(e,-1))
  cover.addEventListener('pointermove',e=>{
    if (trial || state!=='preview' || reduced.matches || e.pointerType!=='mouse') return
    cancelAnimationFrame(frame)
    const {x,y,w,h}=geometry.target
    draw(1,(e.clientY-y)/h*-8,(e.clientX-x)/w*10)
  })
  cover.addEventListener('pointerleave',()=>{
    if (!trial && state==='preview') levelCover()
  })
  for(const link of [cover,read,restart]) link.addEventListener('click',e=>{
    if (modified(e)) return
    e.preventDefault()
    openReader(link.href)
  })
  girl.onclick=()=>choose(girl)
  boy.onclick=()=>choose(boy)
  prev.onclick=()=>browse(-1)
  next.onclick=()=>browse(1)
  back.onclick=()=>returnToShelf()
  inspect.onclick=e=>{if(e.target===inspect && state==='preview') returnToShelf()}

  document.addEventListener('keydown',e=>{
    if (e.ctrlKey || e.metaKey || e.altKey || trial) return
    const dir = e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0
    if (e.key==='Escape' && ['taking','preview','swapping'].includes(state)) {
      e.preventDefault()
      returnToShelf()
    } else if(state==='preview') {
      if (dir) {
        e.preventDefault()
        browse(dir)
      } else if(e.key==='Tab') {
        e.preventDefault()
        const controls=[cover,prev,next,back,restart,read].filter(node=>!node.hidden)
        const pos=controls.indexOf(document.activeElement)
        controls[(pos + (e.shiftKey?-1:1) + controls.length)%controls.length].focus()
      } else if(e.key===' ' && [cover,read,restart].includes(e.target)) {
        e.preventDefault()
        openReader(e.target.href)
      }
    } else if(state==='shelf') {
      if(e.key==='Escape' && !peek.hidden){clearPeek();return}
      const pos=all.indexOf(document.activeElement)
      if(dir || e.key==='Home' || e.key==='End') {
        e.preventDefault()
        const idx=e.key==='Home'?0:e.key==='End'?all.length-1:pos<0?(dir===1?0:all.length-1):wrap(pos+dir)
        all[idx].focus({preventScroll:true})
      } else if(pos>=0 && (e.key===' ' || e.key==='ArrowDown')) {
        e.preventDefault()
        take(pos)
      }
    }
  })
  window.addEventListener('resize',()=>{
    measure()
    if(active>=0 && state!=='opening') draw(amount)
  })
  window.addEventListener('blur',()=>{
    if(trial) finish({pointerId:trial.id,clientX:trial.x,clientY:trial.y},true)
  })

  // Reader links carry the ID of the returning book. The same motion also
  // handles a browser Back restoration whether this page was cached or rebuilt.
  function reShelve(i) {
    if (i<0) return
    cancelAnimationFrame(frame)
    trial=null
    hidePanel()
    release()
    bookmark(i)
    if (all.includes(document.activeElement)) document.activeElement.blur()
    shade.style.removeProperty('background-color')
    select(i)
    draw(1)
    returnToShelf(false,765)
  }
  function returnHash() {
    const i=indexOf(location.hash.slice(1))
    if (i>=0) {
      try { history.replaceState(history.state,'',location.pathname+location.search) } catch {}
      reShelve(i)
    }
    return i
  }
  window.addEventListener('hashchange',returnHash)
  window.addEventListener('pageshow',e=>{
    daylight()
    if (returnHash()>=0) return
    bookmark(indexOf(getStored(markKey)))
    if (e.persisted && leavingFor>=0) reShelve(last>=0?last:leavingFor)
    else if (performance.getEntriesByType('navigation')[0]?.type==='back_forward' && last>=0) reShelve(last)
    leavingFor=-1
  })
  measure()
})()
