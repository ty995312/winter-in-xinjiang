;(() => {
 'use strict'
 const $=id=>document.getElementById(id)
  $('rack').insertAdjacentHTML('beforeend',"<button id=\"post\" aria-haspopup=\"dialog\" aria-label=\"一封新年信\"><span class=\"hung\"><span class=\"thread\"></span><span class=\"mail\"><span class=\"inside fiber\"></span><span class=\"hinge\"><span class=\"lid fiber\"><i>✦<sup>✦</sup></i></span><span class=\"lining fiber\"><i>✦</i></span></span><span class=\"pocket fiber\"></span><span class=\"lap fiber\"></span><span class=\"sprig\"></span><span class=\"wax\"></span></span></span><span class=\"tag\">一封新年信</span></button>")
 document.body.insertAdjacentHTML('beforeend',"<dialog id=\"newYear\" aria-labelledby=\"mailTitle\">\n  <button id=\"shelfBack\" autofocus><span aria-hidden=\"true\">←</span> 返回书架</button>\n  <h2 id=\"mailTitle\"><svg viewBox=\"0 0 52 38\" aria-hidden=\"true\"><use href=\"#leaf\"/></svg>一封新年信<svg viewBox=\"0 0 52 38\" aria-hidden=\"true\"><use href=\"#leaf\"/></svg></h2>\n  <div class=\"mailStage\">\n    <span class=\"mail\"><span class=\"inside fiber\"></span><span class=\"hinge\"><span class=\"lid fiber\"><i>✦<sup>✦</sup></i></span><span class=\"lining fiber\"><i>✦</i></span></span><button id=\"pullNote\" class=\"pullTab fiber\" aria-label=\"向上抽出信纸\" disabled></button><span class=\"pocket fiber\"></span><span class=\"lap fiber\"></span><span class=\"sprig\"></span><button id=\"seal\" class=\"wax\" aria-label=\"长按火漆，拆开信封\" disabled><svg class=\"loop\" aria-hidden=\"true\" viewBox=\"-54 -54 108 108\"><circle r=\"51\" pathLength=\"100\"/></svg></button></span>\n    <div class=\"sendOff\"><svg viewBox=\"0 0 110 84\" class=\"paperJet\" aria-hidden=\"true\"><path d=\"M4 39 104 5 61 77 42 57 29 70 30 50Z\" fill=\"#f6ce6e\" stroke=\"#8a491b\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M4 39 104 5 30 50Z\" fill=\"#fff1b9\"/><path d=\"M30 50 104 5 41 57 29 70Z\" fill=\"#ae651e\"/><path d=\"M41 57 104 5 61 77Z\" fill=\"#edb249\"/><path d=\"M41 57 104 5\" stroke=\"#ffecc0\" stroke-width=\"2\"/></svg></div>\n  </div>\n  <div id=\"remain\">\n    <div id=\"timeStatus\" hidden><span role=\"status\"></span><button id=\"retryTime\" hidden>重新校时</button></div>\n    <div class=\"digits\" role=\"timer\"><span><b>00</b>天</span><span><b>00</b>时</span><span><b>00</b>分</span><span><b>00</b>秒</span></div>\n    <p><svg class=\"line\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><rect x=\"3.5\" y=\"10\" width=\"17\" height=\"12\" rx=\"2.5\"/><path d=\"M7 10V7a5 5 0 1 1 10 0v3 M12 16v2\"/><circle cx=\"12\" cy=\"15\" r=\".9\"/></svg> 北京时间 2027 年 1 月 1 日 00:00 启封</p>\n  </div>\n  <div id=\"gesture\" role=\"status\"></div>\n  <article id=\"stationery\" aria-label=\"新年信\" hidden>\n    <div class=\"paperHalf topPaper fiber\" aria-hidden=\"true\"></div>\n    <div class=\"paperHalf footPaper fiber\" aria-hidden=\"true\"></div>\n    <div id=\"letterScroll\" tabindex=\"0\" role=\"region\" aria-label=\"新年信正文\">\n     <div class=\"writing\">\n      <div class=\"letterhead\" aria-hidden=\"true\">\n        <span class=\"sprig\"></span>\n        <svg viewBox=\"0 0 166 98\" class=\"postmark\">\n          <g fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.35\">\n            <circle cx=\"113\" cy=\"49\" r=\"43\"/><circle cx=\"113\" cy=\"49\" r=\"39\"/>\n            <path d=\"M77 38H149M77 59H149M3 42q15-10 32-3t33-3M3 51q15-10 32-3t32-3M3 60q15-10 32-3t33-3\"/>\n            <path d=\"M112 64l2.5 5 5 2-5 2-2.5 5-2-5-5-2 5-2z\" fill=\"currentColor\"/>\n          </g>\n          <g text-anchor=\"middle\" fill=\"currentColor\">\n            <text x=\"113\" y=\"32\" font-size=\"15\">元 旦</text>\n            <text x=\"113\" y=\"53\" font-size=\"13.5\" font-family=\"Georgia, serif\">2027.01.01</text>\n          </g>\n        </svg>\n      </div>\n      <div id=\"ink\"></div>\n      <div class=\"friends\" aria-hidden=\"true\"><i></i><svg viewBox=\"0 0 260 100\" class=\"postTrail\"><path stroke=\"#af692e\" fill=\"none\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-dasharray=\"2 7\" d=\"M2 56C60 94 128 49 103 38S88 117 197 43\"/></svg><svg viewBox=\"0 0 110 84\" class=\"paperJet\" aria-hidden=\"true\"><path d=\"M4 39 104 5 61 77 42 57 29 70 30 50Z\" fill=\"#f6ce6e\" stroke=\"#8a491b\" stroke-width=\"1.5\" stroke-linejoin=\"round\"/><path d=\"M4 39 104 5 30 50Z\" fill=\"#fff1b9\"/><path d=\"M30 50 104 5 41 57 29 70Z\" fill=\"#ae651e\"/><path d=\"M41 57 104 5 61 77Z\" fill=\"#edb249\"/><path d=\"M41 57 104 5\" stroke=\"#ffecc0\" stroke-width=\"2\"/></svg><i></i></div>\n     </div>\n    </div>\n  </article>\n  <button id=\"readOn\" aria-label=\"继续往下读\"><span>往下读</span><svg class=\"line\" viewBox=\"0 0 24 24\" aria-hidden=\"true\"><path d=\"m5 8 7 7 7-7\"/></svg></button>\n</dialog>\n")
 const button=$('post'), modal=$('newYear'), wax=$('seal'), note=$('pullNote'), stationery=$('stationery')
 const stage=modal.querySelector('.mailStage'),hint=$('gesture'),numbers=[...modal.querySelectorAll('.digits b')]
 const reduced=matchMedia('(prefers-reduced-motion:reduce)')
 const state=()=>modal.dataset.state
 let target, tickJob, pressJob, lidJob, press, pull
 let now=Date.now, serverTime=null, confirmed=false, pending=null, lastCheck=0
 const status=$('timeStatus'), retry=$('retryTime')
 // A keepsake mark only. Even returning readers must pass the normal time check.
 const readMark='memory-shelf.letter.2027.ink1'
 let previouslyRead=false
 try{previouslyRead=localStorage.getItem(readMark)==='yes'}catch{}
 function markRead(){
   previouslyRead=true
   button.classList.add('unwrapped')
   button.querySelector('.tag').textContent='重读新年信'
   button.setAttribute('aria-label','重读新年信')
 }
 if(previouslyRead)markRead()
 const again=document.createElement('button')
 again.id='reopen'
 again.textContent='再拆一次'
 modal.append(again)
 again.onclick=()=>{
   if(!allowed()||state()!=='read')return
   modal.getAnimations({subtree:true}).forEach(a=>a.cancel())
   stationery.hidden=true
   modal.classList.remove('unsealed')
   set('ready','长按火漆')
   wax.focus({preventScroll:true,focusVisible:false})
 }
  // Local file previews use the device clock. Hosted pages only use the
 // same-origin HTTP Date and elapsed monotonic time between checks.
 if(location.protocol!=='file:'){
   serverTime=async signal=>{
     const url=new URL('./index.html',location.href)
     url.searchParams.set('letter-time',Math.random().toString(36).slice(2))
     const response=await fetch(url,{method:'HEAD',cache:'no-store',credentials:'omit',mode:'same-origin',redirect:'error',signal})
     const stamp=Date.parse(response.headers.get('Date')||'')
     if(!response.ok||!Number.isFinite(stamp))throw Error('Unavailable server time')
     return stamp
   }
 }

 async function openPacket(){
   if(!window.readNewYearPacket)await new Promise((resolve,reject)=>{
     const file=document.createElement("script")
     file.src="new-year-packet.js?v=1228n"
     file.onload=()=>{file.remove();resolve()}
     file.onerror=()=>{file.remove();reject(Error("Letter unavailable"))}
     document.head.append(file)
   })
   return window.readNewYearPacket()
 }
 const scroll=$('letterScroll'), more=$('readOn')
 let preparing=false, letterLoaded=false
 function write({rows,font}){
   if(font && window.FontFace){
     const face=new FontFace('LetterWen','url(data:font/woff2;base64,'+font+')')
     document.fonts.add(face)
     face.load().catch(()=>document.fonts.delete(face))
   }
   const sheet=document.createDocumentFragment()
   for(const [type,text,second] of rows){
     const p=document.createElement('p')
     p.className='ink-'+type
     if(type==='quote')p.lang='en'
     p.textContent=text
     if(second){
       const line=document.createElement('span')
       line.textContent=second
       p.append(line)
     }
     sheet.append(p)
   }
   $('ink').replaceChildren(sheet)
 }
 async function prepare(){
   if(preparing)return
   preparing=true
   status.hidden=false
   retry.hidden=true
   status.firstElementChild.textContent='正在取信…'
   try{
     write(await openPacket())
     letterLoaded=true
     status.hidden=true
     tick()
   }catch{
     if(!modal.open)return
     status.firstElementChild.textContent='信还在路上，请稍后重试'
     retry.textContent='重新取信'
     retry.hidden=false
     tickJob=setTimeout(sync,10000)
   }finally{preparing=false}
 }
 function startReading(){
   stationery.hidden=false
   scroll.scrollTop=0
   more.hidden=false
   scroll.focus({preventScroll:true,focusVisible:false})
 }
 scroll.onscroll=()=>{more.hidden=scroll.scrollTop>12}
 more.onclick=()=>{
   scroll.focus({preventScroll:true,focusVisible:false})
   scroll.scrollBy({top:Math.max(90,scroll.clientHeight-90),behavior:reduced.matches?'auto':'smooth'})
 }
 function allowed(){return serverTime ? confirmed : now()>=target}
 function cancelSync(){
   pending?.abort()
   pending=null
 }
 async function sync(){
   if(!modal.open||state()!=='locked'||pending)return
   clearTimeout(tickJob)
   if(!serverTime||confirmed){tick();return}
   const job=new AbortController()
   pending=job
   status.hidden=false
   retry.hidden=true
   retry.textContent='重新校时'
   status.firstElementChild.textContent='正在核对北京时间…'
   const timeout=setTimeout(()=>job.abort(),8000)
   try{
     const stamp=await serverTime(job.signal)
     if(job!==pending)return
     lastCheck=performance.now()
     const reference=lastCheck
     now=()=>stamp+performance.now()-reference
     // Passing a projected deadline only triggers a new check. A fresh
     // response dated at or after midnight enables the seal.
     confirmed=stamp>=target
     status.hidden=true
     tick()
   }catch{
     if(job!==pending)return
     status.firstElementChild.textContent='暂时无法校时'
     retry.hidden=false
     tickJob=setTimeout(sync,30000)
   }finally{
     clearTimeout(timeout)
     if(job===pending)pending=null
   }
 }
 retry.onclick=sync
 const pad=n=>String(n).padStart(2,'0')
 function set(name,label=''){
   modal.dataset.state=name
   wax.disabled=name!=='ready'
   note.disabled=name!=='pull'
   hint.textContent=label
 }
 function play(node,frames,duration){
   if(!reduced.matches)node.animate(frames,{duration,easing:'cubic-bezier(.22,.8,.25,1)'})
 }
 function tick(){
   clearTimeout(tickJob)
   if(!modal.open||state()!=='locked')return
   const ms=target-now()
   if(allowed()){
     if(!letterLoaded){prepare();return}
     if(previouslyRead){
       set('read')
       startReading()
       play(stationery,[{opacity:0},{opacity:1}],400)
       return
     }
     set('ready','长按火漆')
     wax.focus({preventScroll:true,focusVisible:false})
     play(hint,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],540)
     return
   }
   if(serverTime&&(ms<=0 || performance.now()-lastCheck>=900000)){sync();return}
   const s=Math.ceil(ms/1000)
   ;[Math.floor(s/86400),Math.floor(s/3600)%24,Math.floor(s/60)%60,s%60].forEach((n,k)=>{
     if(numbers[k].textContent!==pad(n))numbers[k].textContent=pad(n)
   })
   tickJob=setTimeout(tick,Math.min(1000,ms%1000+10))
 }
 function open(){
   if(modal.open || $('room').dataset.mode!=='shelf')return
   const from=button.querySelector('.mail').getBoundingClientRect()
   target=Date.parse('2027-01-01T00:00:00+08:00')
   status.hidden=true
   modal.classList.remove('unsealed')
   stationery.hidden=true
   set('locked')
   modal.showModal()
   sync()
   const to=stage.getBoundingClientRect()
   const dx=from.left+from.width/2-to.left-to.width/2,dy=from.top+from.height/2-to.top-to.height/2
   play(stage,[{transform:'translate(-50%,-50%) translate('+dx+'px,'+dy+'px) rotate(6deg) scale('+from.width/to.width+')'},{transform:'translate(-50%,-50%)'}],700)
 }
 function clearHold(){
   clearTimeout(pressJob);press=null
   wax.classList.remove('isHeld')
 }
 function cancelPull(){
   pull=null
   note.style.removeProperty('transition')
   note.style.removeProperty('transform')
 }
 function reset(){
   cancelSync()
   clearTimeout(tickJob);clearTimeout(lidJob);clearHold();cancelPull()
   modal.getAnimations({subtree:true}).forEach(a=>a.cancel())
   modal.classList.remove('unsealed')
   stationery.hidden=true;set('closed')
 }
 function close(){
   reset();modal.close()
   if(location.hash==='#letter')history.replaceState(history.state,'',location.pathname+location.search)
   button.focus({preventScroll:true})
 }
 function unseal(){
   if(state()!=='ready'||!allowed())return
   clearHold()
   set('opening')
   modal.classList.add('unsealed')
   lidJob=setTimeout(()=>{
     if(state()!=='opening'||!modal.open)return
     set('pull','向上抽出信纸')
     note.focus({preventScroll:true,focusVisible:false})
   },reduced.matches?10:1340)
 }
 function hold(id){
   if(press!=null||state()!=='ready')return
   if(!allowed()){set('locked');sync();return}
   press=id
   wax.classList.add('isHeld')
   pressJob=setTimeout(unseal,860)
 }
 function read(){
   if(state()!=='pull'||!allowed())return
   markRead()
   try{localStorage.setItem(readMark,'yes')}catch{}
   const r=note.getBoundingClientRect()
   set('read')
   startReading()
   const p=stationery.getBoundingClientRect()
   const dy=r.y+r.height/2-p.y-p.height*.75
   const first='translate(-50%,-50%) translateY('+dy+'px) scale('+r.width/p.width+','+2*r.height/p.height+')'
   play(stationery,[{transform:first,opacity:0},{offset:.27,opacity:1},{transform:'translate(-50%,-50%)',opacity:1}],820)
   play(stage,[{opacity:1,transform:'translate(-50%,-50%)'},{opacity:0,transform:'translate(-50%,10%) rotate(-4deg)'}],550)
   cancelPull()
 }
 wax.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0||state()!=='ready')return
   e.preventDefault()
   wax.setPointerCapture(e.pointerId);hold(e.pointerId)
 })
 for(const type of ['pointerup','pointercancel','lostpointercapture'])wax.addEventListener(type,e=>{if(press===e.pointerId)clearHold()})
 wax.onkeydown=e=>{
   if([' ','Enter'].includes(e.key)){e.preventDefault();if(!e.repeat)hold('keyboard')}
 }
 wax.onkeyup=e=>{if(press==='keyboard'){e.preventDefault();clearHold()}}
 wax.onblur=clearHold
 wax.onclick=e=>{if(e.detail===0&&!press&&state()==='ready')hold('accessible')}
 note.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0||state()!=='pull')return
   e.preventDefault()
   pull={id:e.pointerId,y:e.clientY,x:e.clientX,h:note.offsetHeight}
   note.setPointerCapture(e.pointerId)
   note.style.transition='none'
 }
 note.onpointermove=e=>{
   if(!pull||pull.id!==e.pointerId)return
   note.style.transform='translateY('+(-28-Math.max(0,Math.min(68,(pull.y-e.clientY)/pull.h*100)))+'%)'
 }
 note.onpointerup=e=>{
   if(!pull||pull.id!==e.pointerId)return
   const dy=pull.y-e.clientY
   if(dy>=Math.min(62,pull.h*.21)||Math.hypot(dy,pull.x-e.clientX)<7)read()
   else cancelPull()
 }
 note.onpointercancel=cancelPull
 note.onlostpointercapture=cancelPull
 note.onclick=e=>{if(!e.detail)read()}
 modal.addEventListener('keydown',e=>{
   e.stopPropagation()
   if(e.key==='ArrowUp'&&state()==='pull'){e.preventDefault();read()}
 })
 modal.oncancel=e=>{e.preventDefault();close()}
 modal.oncontextmenu=e=>{if(state()!=='read')e.preventDefault()}
 window.addEventListener('blur',()=>{clearHold();cancelPull()})
 function resume(){
   if(!modal.open)return
   if(!allowed()&&state()!=='locked'){reset();set('locked')}
   sync()
 }
 window.addEventListener('online',resume)
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()})
 document.addEventListener('visibilitychange',()=>{if(document.hidden){clearHold();cancelPull()}else resume()})
 $('shelfBack').onclick=close
 button.onclick=open
 window.addEventListener('hashchange',()=>{
   if(location.hash==='#letter')open()
   else if(modal.open)close()
 })
 if(location.hash==='#letter')open()
})()
