const $=id=>document.getElementById(id)
const count=memories.length
const pad=x=>String(x).padStart(2,'0')
const svg=id=>'<svg aria-hidden="true"><use href="#'+id+'"/></svg>'
const clamp=i=>Math.min(count-1,Math.max(0,i))
const requested=()=>clamp((Number(location.hash.slice(1))||1)-1|0)
const reduced=matchMedia('(prefers-reduced-motion:reduce)')
const chosen=Array(count).fill(0)
let at=requested(), busy=false, lastFocus, gesture, suppress=false, mode=''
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
function mount(i,side){
 const m=memories[i], pics=photos[i], k=chosen[i], p=pics[k]
 const page=document.createElement('section')
 page.className='paper '+side
 page.style.setProperty('--ink',m.ink)
 if (side==='right'){
  page.innerHTML='<button class="artwork" data-art aria-label="放大插画，'+m.name+'" style="'+artStyle(i)+'"></button><div class="words">'+
  m.lines.map(l=>'<p>'+l+'</p>').join('')+'</div><div class="folio">'+pad(i*2+2)+'</div>'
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
 if(requested()!==at)history.replaceState(null,'','#'+(at+1))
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
 if(oldArt!==artIndex(at)){
  const illustration=$('book').querySelector('.artwork')
  illustration.style.cssText=artStyle(at)
  if(!reduced.matches)illustration.animate([{opacity:.35,transform:'translateY(1%)'},{opacity:1}],{duration:320})
 }
 if(focus)page.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 if(!reduced.matches)page.querySelector('.print').animate([{opacity:.65,transform:'rotate(-.35deg) scale(.96)'},{opacity:1}],{duration:240})
 $('live').textContent=m.steps[j]+'，'+photos[at][j].date+' '+photos[at][j].time
}
function show(kind){
 if(busy)return
 mode=kind; lastFocus=document.activeElement
 const panel=$('overlay'),body=$('dialogContent'),m=memories[at],k=chosen[at]
 body.replaceChildren()
 if(kind==='contents'){
  panel.setAttribute('aria-label','相册目录')
  body.innerHTML='<h2>半日食光</h2><div class="grid">'+memories.map((e,i)=>'<button data-page="'+i+'" '+(i===at?'aria-current="page"':'')+'><i style="'+artStyle(i)+'"></i><span>'+e.name+'</span><small>'+e.pictures[0].date.slice(5).replace("-",".")+'</small></button>').join('')+'</div>'
 } else {
  panel.setAttribute('aria-label',m.name+(kind==='art'?'插画':'照片'))
  body.innerHTML=kind==='art'?'<div role="img" aria-label="'+m.name+'插画" class="painting" style="'+artStyle(at)+'"></div>':'<img class="large" src="'+photos[at][k].src+'" alt="'+m.alt[k]+'">'
 }
 panel.className=kind;panel.hidden=false;$('reader').inert=true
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
 else if(mode!=='contents'||e.target.closest('#close')||e.target===$('overlay'))hide()
})
$('menu').onclick=()=>show('contents')
$('prev').onclick=()=>go(at-1)
$('next').onclick=()=>go((at+1)%count)
$('jump').max=count
$('total').textContent=pad(count)
$('jump').oninput=e=>{go(+e.target.value-1,true)}
$('book').onclick=e=>{
 if(suppress||busy)return
 const b=e.target.closest('button')
 if(!b){go(at+(e.target.closest('.left')?-1:1));return}
 if(b.hasAttribute('data-shot'))changeShot(+b.dataset.shot,e.detail===0)
 else show(b.hasAttribute('data-photo')?'photo':'art')
}
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return
 if(mode){
  if(e.key==='Escape')hide()
  if(e.key==='Tab'){
    const buttons=[...$('overlay').querySelectorAll('button')]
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
const vertical=matchMedia('(orientation:portrait)')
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
addEventListener('hashchange',()=>{if(mode)hide();go(requested())})
draw()
