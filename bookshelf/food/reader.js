const $=id=>document.getElementById(id)
const count=memories.length
const pad=x=>String(x).padStart(2,'0')
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const clamp=i=>Math.min(count-1,Math.max(0,i))
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const vertical=matchMedia('(orientation:portrait)')
const progressKey='memory-shelf.progress.food', picksKey='memory-shelf.food.picks'
function stored(key) {
 try{return JSON.parse(localStorage.getItem(key))||{}}catch{return {}}
}
// Keep each choice tied to the first photo, even if earlier groups are added.
const saved=stored(picksKey)
const chosen=photos.map(pics=>{
 const n=saved[pics[0].src]
 return Number.isInteger(n)&&n>=0&&n<pics.length?n:0
})
function requested(){
 const match=/^#(\d+)(?:-(\d+))?$/.exec(location.hash||stored(progressKey).hash||'')
 const i=clamp(Number(match?.[1]||1)-1)
 const k=Math.min(photos[i].length-1,Math.max(0,Number(match?.[2]||1)-1))
 return {i,k}
}
const initial=requested()
let at=initial.i, busy=false, lastFocus, gesture, suppress=false, mode='', flight
chosen[at]=initial.k
let manual=false
try{manual=sessionStorage.getItem('memory-shelf.sideways')==='1'}catch{}
function rememberPlace(){
 const k=chosen[at], n=photos[at].length, m=memories[at]
 const hash='#'+(at+1)+(k?'-'+(k+1):'')
 const title=m.steps?.[k]||m.name
 const label='第 '+(at+1)+' 组'+(n>1?' · '+(k+1)+' / '+n:'')
 if(location.hash!==hash)try{history.replaceState(null,'',hash)}catch{}
 try{
  localStorage.setItem(progressKey,JSON.stringify({hash,label,title,thumb:photos[at][k].src}))
  localStorage.setItem('memory-shelf.last-book','food')
  const picks=stored(picksKey)
  picks[photos[at][0].src]=k
  localStorage.setItem(picksKey,JSON.stringify(picks))
 }catch{}
}
// Paintings keep their own positions in the sheets even when a new story
// is inserted between existing dates. Some exchanges have two viewpoints.
const artIndex=i=>{
 const m=memories[i]
 return m.alternateArt!=null && chosen[i]===photos[i].length-1?m.alternateArt:m.art
}
const artFile=n=>{
 const file='media/dish'+String.fromCharCode(97+Math.floor(n/4))+'.webp'
 return typeof assets==='undefined'?file:assets[file]
}
const artStyle=(i,n=artIndex(i))=>{
 const x=n%2,y=Math.floor(n/2)%2
 // Crop inside each panel to avoid showing the adjacent painting.
 return 'background-image:url('+artFile(n)+');background-size:'+(n===4?'210%':'201%')+';background-position:'+x*100+'% '+y*100+'%'
}
function orient(){
 const prompt=vertical.matches&&!manual
 $('desk').hidden=prompt
 $('rotate').hidden=!prompt
 if(prompt){
  $('preview').style.cssText=artStyle(at)
  $('previewName').textContent=memories[at].name
 }
}
$('manual').onclick=()=>{
 manual=true
 try{sessionStorage.setItem('memory-shelf.sideways','1')}catch{}
 orient()
}
vertical.addEventListener('change',orient)

// Paper tabs on the outer margin connect just these three memories.
const lakeURL=k=>'../../?from=food&shot='+(k+1)+'#sayram'
function connection(m,k){
 if(m.name==='谁负责拍吃的')return '<a class="tab" href="'+lakeURL(k)+'" data-lake aria-label="乘纸飞机去北疆冬日的赛里木湖">'+svg('air')+'<span>飞去北疆</span></a>'
 const before=m.name==='紫色的碗呢'
 if(!before&&m.name!=='这回轮到我了')return ''
 const dest=memories.findIndex(e=>e.name===(before?'这回轮到我了':'紫色的碗呢'))
 if(dest===-1)return ''
 return '<button class="tab" data-pair="'+dest+'" aria-label="'+(before?'五天后':'五天前')+'，'+memories[dest].name+'">'+svg('note')+'<span>'+(before?'五天后':'五天前')+'</span></button>'
}
function mount(i,side){
 const m=memories[i], pics=photos[i], k=chosen[i], p=pics[k]
 const page=document.createElement('section')
 page.className='paper '+side
 page.style.setProperty('--ink',m.ink)
 if (side==='right'){
  page.innerHTML='<button class="artwork" data-art aria-label="放大插画，'+m.name+'" style="'+artStyle(i)+'"></button><div class="words">'+
  m.lines.map(l=>'<p>'+l+'</p>').join('')+'</div>'+connection(m,k)+'<div class="folio">'+pad(i*2+2)+'</div>'
 } else {
  const tabs=m.steps?'<div class="steps" role="group" aria-label="这组照片">'+m.steps.map((s,j)=>'<button aria-pressed="'+(k===j)+'" data-shot="'+j+'">'+s+'</button>').join('')+'</div>':''
  page.innerHTML='<div class="date"><time datetime="'+p.date+'T'+p.time+':00+08:00">'+p.date.replaceAll('-',' . ')+'<em></em>'+p.time+'</time></div>'+
   '<h2>'+m.name+'</h2>'+
   '<div class="picture '+(tabs?'multiple':'')+'"><button class="print" data-photo aria-label="放大照片，'+m.alt[k]+'"><img src="'+p.src+'" alt="'+m.alt[k]+'" width="'+p.w+'" height="'+p.h+'" draggable="false">'+svg('zoom')+'</button></div>'+
   tabs+'<div class="folio">'+pad(i*2+1)+'</div>'
  page.style.setProperty('--ratio',p.w/p.h)
  if(Math.max(p.w,p.h)<600)page.querySelector('.print').style.maxWidth=p.w+'px'
 }
 return page
}
function update(){
 $('curr').textContent=pad(at+1)
 $('prev').disabled=at===0
 $('next').setAttribute('aria-label',at===count-1?'从头再读':'下一页')
 $('next').innerHTML=svg(at===count-1?'again':'arrow')
 $('next').classList.toggle('back',at===count-1)
 $('jump').value=at+1
 $('jump').style.setProperty('--read',(at/(count-1))*100+'%')
 $('jump').setAttribute('aria-valuetext',memories[at].name)
 $('live').textContent='第'+(at+1)+'组，'+memories[at].name
 rememberPlace()
 orient()
 const next=(at+1)%count
 for(const p of [...photos[at],photos[next][0]])new Image().src=p.src
 if(artFile(artIndex(next))!==artFile(artIndex(at)))new Image().src=artFile(artIndex(next))
}
function draw(){
 $('book').replaceChildren(mount(at,'left'),mount(at,'right'))
 update()
}
function go(n,instant=false){
 const to=clamp(n)
 if(busy||to===at){$('jump').value=at+1;return}
 const from=at
 at=to
 if(reduced.matches||instant){draw();return}
 busy=true
 const forward=at>from
 const old=forward?'right':'left', flipped=forward?'left':'right'
 const sheet=document.createElement('div')
 sheet.className='turn '+old
 sheet.inert=true
 sheet.append(mount(from,old),mount(at,flipped))
 $('book').replaceChildren(mount(from,flipped),mount(at,old),sheet)
 $('book').inert=true
 const end=forward?-180:180
 const anim=sheet.animate([{transform:'rotateY(0deg)'},{transform:'rotateY('+end+'deg)'}],{duration:560,fill:'both',easing:'cubic-bezier(.36,.05,.15,1)'})
 anim.finished.catch(()=>{}).then(()=>{busy=false;$('book').inert=false;draw()})
}
function changeShot(k,focus){
 const m=memories[at]
 if(!m.steps||busy)return
 const j=(k+m.steps.length)%m.steps.length
 const oldArt=artIndex(at)
 chosen[at]=j
 const page=mount(at,'left')
 $('book').querySelector('.left').replaceWith(page)
 const plane=$('book').querySelector('[data-lake]')
 if(plane)plane.href=lakeURL(j)
 if(oldArt!==artIndex(at)){
  const illustration=$('book').querySelector('.artwork')
  illustration.style.cssText=artStyle(at)
  if(!reduced.matches)illustration.animate([{opacity:.35,transform:'translateY(1%)'},{opacity:1}],{duration:320})
 }
 if(focus)page.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 if(!reduced.matches)page.querySelector('.print').animate([{opacity:.65,transform:'rotate(-.35deg) scale(.96)'},{opacity:1}],{duration:240})
 $('live').textContent=m.steps[j]+'，'+photos[at][j].date+' '+photos[at][j].time
 rememberPlace()
 orient()
}
function toggleStory(open){
 $('remember').setAttribute('aria-expanded',String(open))
 $('remember').querySelector('span').textContent=open?'收起故事':'回看那天'
 $('story').hidden=!open
}
function zoom(kind){
 mode=kind
 const m=memories[at],k=chosen[at],art=kind==='art'
 $('overlay').setAttribute('aria-label',m.name+(art?'插画':'照片'))
 $('view').innerHTML=art?'<span role="img" aria-label="'+m.name+'插画" class="painting" style="'+artStyle(at)+'"></span>':'<img class="large" src="'+photos[at][k].src+'" alt="'+m.alt[k]+'">'
 $('swapView').querySelector('span').textContent=art?'看照片':'看插画'
 $('view').setAttribute('aria-label',art?'切换到照片':'切换到插画')
}
function show(kind){
 if(busy)return
 mode=kind; lastFocus=document.activeElement
 const panel=$('overlay'),body=$('dialogContent'),m=memories[at],k=chosen[at]
 body.replaceChildren()
 $('zoomTools').hidden=kind==='contents'
 if(kind==='contents'){
  panel.setAttribute('aria-label','相册目录')
  body.innerHTML='<h2>半日食光</h2><div class="grid">'+memories.map((e,i)=>'<button data-page="'+i+'" '+(i===at?'aria-current="page"':'')+'><i style="'+artStyle(i)+'"></i><span>'+e.name+'</span><small>'+e.pictures[0].date.slice(5).replace("-",".")+'</small></button>').join('')+'</div>'
 } else {
  const shot=photos[at][k]
  body.innerHTML='<button id="view"></button><section id="story" hidden><time>'+shot.date.replaceAll('-',' . ')+'　'+shot.time+'</time><h2>'+m.name+'</h2>'+m.lines.map(l=>'<p>'+l+'</p>').join('')+'</section>'
  toggleStory(false)
  zoom(kind)
 }
 panel.className=kind==='contents'?kind:'zoom';panel.hidden=false;$('reader').inert=true
 if(kind==='contents')body.querySelector('[aria-current]').scrollIntoView({block:'center',inline:'nearest'})
 $('close').focus({preventScroll:true})
}
function hide(){
 mode='';$('reader').inert=false;$('overlay').hidden=true
 $('dialogContent').replaceChildren()
 if(lastFocus?.isConnected)lastFocus.focus({preventScroll:true})
}
$('overlay').addEventListener('click',e=>{
 const item=e.target.closest('[data-page]')
 if(item){hide();go(Number(item.dataset.page))}
 else if(e.target.closest('#swapView,#view'))zoom(mode==='photo'?'art':'photo')
 else if(e.target.closest('#remember'))toggleStory($('story').hidden)
 else if(e.target.closest('#close')||e.target===$('overlay')||e.target===$('dialogContent'))hide()
})
$('menu').onclick=()=>show('contents')
$('prev').onclick=()=>go(at-1)
$('next').onclick=()=>go((at+1)%count)
$('jump').max=count
$('total').textContent=pad(count)
$('jump').oninput=e=>{go(+e.target.value-1,true)}
function fly(href){
 const plane=$('flying')
 if(reduced.matches||!plane.animate){location.assign(href);return}
 busy=true;plane.hidden=false
 flight=plane.animate([
  {transform:'translate(0,0) rotate(-25deg) scale(.4)',opacity:0},
  {transform:'translate(-3cqw,-8cqw) rotate(-80deg)',opacity:1,offset:.23},
  {transform:'translate(-39cqw,-11cqw) rotate(-138deg) scale(1.5)',opacity:1,offset:.5},
  {transform:'translate(-64cqw,5cqw) rotate(-161deg) scale(1.2)',opacity:1,offset:.75},
  {transform:'translate(-97cqw,-19cqw) rotate(-105deg) scale(.7)',opacity:0}
 ],{duration:940,easing:'ease-in-out'})
 flight.finished.then(()=>location.assign(href),()=>{}).finally(()=>{
  busy=false;plane.hidden=true;flight=null
 })
}
$('book').onclick=e=>{
 if(suppress||busy){e.preventDefault();return}
 const link=e.target.closest('[data-lake]')
 if(link){
  if(e.metaKey||e.ctrlKey||e.altKey||e.shiftKey)return
  e.preventDefault();fly(link.href);return
 }
 const b=e.target.closest('button')
 if(!b){go(at+(e.target.closest('.left')?-1:1));return}
 if(b.hasAttribute('data-shot'))changeShot(+b.dataset.shot,e.detail===0)
 else if(b.hasAttribute('data-pair'))go(+b.dataset.pair)
 else show(b.hasAttribute('data-photo')?'photo':'art')
}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(flight){if(e.key==='Escape')flight.cancel();return}
 if($('desk').hidden){if(e.key==='Escape')location.href='../index.html#food';return}
 if(mode){
  if(e.key==='Escape')hide()
  if(mode!=='contents'&&(e.key==='ArrowLeft'||e.key==='ArrowRight'))zoom(mode==='photo'?'art':'photo')
  if(e.key==='Tab'){
   const buttons=[...$('overlay').querySelectorAll('button')].filter(b=>!b.closest('[hidden]'))
    if(e.shiftKey&&document.activeElement===buttons[0]){e.preventDefault();buttons.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===buttons.at(-1)){e.preventDefault();buttons[0].focus()}
  }
  return
 }
 if(e.target===$('jump'))return
 if(e.key==='ArrowLeft'||e.key==='PageUp')go(at-1)
 if(e.key==='ArrowRight'||e.key==='PageDown')go(at+1)
 if(e.key==='Home')go(0)
 if(e.key==='End')go(count-1)
 if(e.key==='Escape')location.href='../index.html#food'
})
$('book').addEventListener('pointerdown',e=>{
 suppress=false
 if(busy||!e.isPrimary||e.button!==0){gesture=null;return}
 gesture={id:e.pointerId,x:e.clientX,y:e.clientY}
})
window.addEventListener('pointercancel',()=>gesture=null)
window.addEventListener('pointerup',e=>{
 if(!gesture||e.pointerId!==gesture.id)return
 const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y
 const [along,cross]=vertical.matches?[dy,dx]:[dx,dy]
 gesture=null
 if(Math.abs(along)<32||Math.abs(along)<Math.abs(cross)*1.2)return
 suppress=true;setTimeout(()=>suppress=false,360)
 go(at+(along<0?1:-1))
})
addEventListener('hashchange',()=>{
 if(mode)hide()
 const {i,k}=requested()
 chosen[i]=k
 if(i===at)draw()
 else go(i)
})
addEventListener('pageshow',e=>{if(e.persisted){orient();rememberPlace()}})
draw()
