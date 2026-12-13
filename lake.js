(() => {
  const {sin,cos,PI,abs}=Math;
  const clamp=x=>Math.max(0,Math.min(1,x));
  function smooth(x){x=clamp(x);return x*x*(3-2*x)}
  const span=(t,a,b)=>smooth((t-a)/(b-a));
  const noise=i=>{const n=sin(31.037*i+24.663)*12649.128;return n-Math.floor(n)};
  function path(c,d,hue,weight=0){
    const p=new Path2D(d);
    if(weight){c.lineWidth=weight;c.strokeStyle=hue;c.stroke(p)}
    else{c.fillStyle=hue;c.fill(p)}
  }
  function dot(c,x,y,r,hue,ry=r,angle=0){
    c.beginPath();c.ellipse(x,y,r,ry,angle,0,PI*2);
    c.fillStyle=hue;c.fill();
  }
  function star(c,x,y,r,color) {
    c.save();c.translate(x,y);c.scale(r,r*1.1);
    path(c,'M-1 0 Q-.1 -.1 0 -1 Q.12 -.13 1 0 Q.12 .1 0 1 Q-.1 .12 -1 0',color);
    c.restore();
  }
  function bird(c,t,x,y,flap,size,dir,tilt,nod=0){
    c.save();c.translate(x,y);c.scale(dir*size,size);c.rotate(tilt);
    c.lineJoin=c.lineCap='round';
    const wing=sin(31*t)*flap, ink='#153552';
    // Wingtips lead the downstroke. The primary feathers fold away on landing.
    c.save();c.translate(-26,-32);c.rotate(-.23+sin(t*6)*.09);
    path(c,'M4 5 L-64 -6 Q-78 6 -60 10 L-59 15 L-5 17Z','#214571');
    path(c,'M-62 0 L-30 4 L-50 6Z','#78b8dc');c.restore();
    if(flap>.04){
      c.save();c.translate(-2,-45);c.rotate(1.19*wing);
      path(c,'M7 11 Q49 -77 -23 -76 Q-32 -28 -19 12Z','#2e5585');c.restore();
    }
    if(flap<.86){
      path(c,'M-14 -16 l3 18 -10 3 M7 -18 l0 21 13 3','#5a3c3a',3.8);
      path(c,'M-9 3 l5 3 M8 3 l-6 3','#66392d',3);
    }
    dot(c,-6,-40,49,'#163c64',36,-.25);
    dot(c,2,-37,43,'#f9c053',30,-.21);
    dot(c,12,-31,32,'#ffe598',22,-.13);
    c.save();c.translate(24,-67);c.rotate(nod);
    dot(c,0,0,35,ink,32);
    path(c,'M-32 -7 Q-22 -44 12 -32 Q31 -26 32 -12 Q8 -22 -32 -7','#266ba3');
    path(c,'M-27 -10 Q7 -32 31 -13 L33 -8 Q8 -19 -27 -4Z','#c9e9e8');
    path(c,'M-16 0 Q-9 30 19 19 Q31 15 33 4 Q4 10 -16 0Z','#fff5d9');
    path(c,'M32 -4 L52 5 L32 8Z','#4e3830');
    const blink=abs(sin(t*3.2))<.078;
    dot(c,12,-4,6,'#08172a',blink?1:6);
    if(!blink)dot(c,14,-6,2.6,'white');
    c.restore();
    c.save();c.translate(-2,-48);c.rotate(.19+wing*1.25);
    c.scale(1+.38*flap,1+.2*flap);
    path(c,'M5 11 Q-19 34 -69 17 L-56 11 L-63 5 Q-21 -32 5 -8 Q14 -1 5 11Z','#235689');
    path(c,'M-2 -8 Q-24 -20 -49 0 Q-32 8 -14 1Z','#5eabd0');
    path(c,'M-12 7 Q-31 13 -48 10','#e4f3e6',3);
    c.restore();c.restore();
  }
  // Length parameterization keeps the flight speed even through the small loop.
  const flight=(()=>{
    const pts=[[-126,227],[242,375],[536,265],[640,161],[796,232],[928,140],
      [1031,235],[921,356],[810,441],[695,362],[554,242],[377,153],[-128,267]];
    const out=[];let total=0;
    for(let i=0;i<pts.length-1;i++)for(let j=0;j<64;j++){
      const p=j/64;
      const point=[0,1].map(k=>{
        const [a,b,d,e]=[-1,0,1,2].map(o=>pts[Math.min(pts.length-1,Math.max(i+o,0))][k]);
        return b+.5*p*(d-a+p*(2*a-5*b+4*d-e+p*(3*(b-d)+e-a)));
      });
      const last=out[out.length-1];
      if(last)total+=Math.hypot(point[0]-last.x,point[1]-last.y);
      out.push({x:point[0],y:point[1],s:total});
    }
    return out.map(pt=>({...pt,s:pt.s/total}));
  })();
  function burst(c,t,x,y,delay){
    const a=t-delay;
    if(a<0||a>2.4)return;
    const colors=['#fe6226','#fffdf2','#f9a82b','#ffd968','#ed7161'];
    for(let i=0;i<30;i++){
      const age=(a-.14*noise(i+1))/(1.38+.76*noise(i+2));
      if(age<=0||age>=1)continue;
      const vx=(noise(i+45)-.5)*440, h=90+noise(i+87)*242;
      const dx=x+vx*age+age*age*45,dy=y-4*h*age*(1-age);
      c.save();c.translate(dx,dy);c.rotate(age*14+i*2);
      c.globalAlpha=1-span(age,.57,1);
      if(i%4===2)star(c,0,0,11,colors[i%5]);
      else {c.fillStyle=colors[i%5];c.fillRect(-4,-7,8,14)}
      c.restore();
    }
  }
  function lake(c,t) {
    for(let i=0;i<21;i++){
      const glow=Math.pow(Math.max(0,sin(3.7*t+i*4.025)),6);
      const x=i%3===0?1420+236*noise(i):23+429*noise(i);
      star(c,x,774+noise(i+18)*111,glow*12,'#fff9c8');
    }
    const u=clamp((t-.35)/12.5),idx=flight.findIndex(p=>p.s>=u);
    const pt=flight[idx],before=flight[Math.max(0,idx-2)],after=flight[Math.min(flight.length-1,idx+2)];
    c.save();c.lineCap='round';c.setLineDash([14,13]);c.lineWidth=5.8;
    c.strokeStyle='#ffffef';c.globalAlpha=.85*(1-span(t,10.8,13.35));c.beginPath();
    for(let j=0;j<idx;j++)if(flight[j].s>Math.min(.255,u-.18))c.lineTo(flight[j].x,flight[j].y);
    c.stroke();c.restore();
    const dir=(after.x<before.x)?-1:1;
    const angle=Math.atan2(after.y-before.y,Math.abs(after.x-before.x));
    bird(c,t,pt.x,pt.y+30,.8+.18*sin(5*t),.72+.21*sin(t*1.4),dir,angle*.43,.1*cos(t*5));
    ensemble(c,t);
  }
  window.drawLake=(c,t)=>{
    c.clearRect(0,0,1672,941);
    c.save();c.lineCap=c.lineJoin='round';lake(c,t);c.restore();
  };
  // Positions are in the coordinates of this print. The camera stays fixed to the jeep.
  // Individual walking speeds and palm contacts were timed against the 15 s film.
  const xKeys=[
    [0,1010,1125,1170,1245],[1.82,1008,1116,1161,1238],
    [2.5,970,1055,1134,1205],[3,930,1015,1105,1173],
    [3.5,886,967,1061,1140],[4,846,924,1032,1110],
    [4.5,796,881,987,1071],[5,754,839,938,1036],
    [5.5,707,792,891,995],[6,660,745,849,954],
    [6.5,623,701,807,910],[7,580,664,765,869],
    [7.5,543,626,729,835],[8,508,601,700,808],
    [8.52,493,583,687,792],[9.1,495,590,690,802],
    [9.85,513,610,711,818],[10.68,525,620,719,821],
    [11.15,532,619,723,826],[11.82,546,617,724,824],
    [12.3,547,616,723,828],[13.08,513,624,713,821],
    [13.64,523,613,724,819],[14.12,533,614,739,825],
    [14.7,542,620,747,832],[15,550,625,745,854]
  ];
  const outfits=[
    // parka, shaded panels, trim, bottom, shoes, hat, hair
    ['#224c72','#142f52','#6794b2','#285377','#b96030','#fff0d3','#563523'],
    ['#79506a','#533655','#c7888b','#ffeece','#a34829','#362737','#30212d'],
    ['#f4e8d1','#c1aba2','#fff8e5','#e5deda','#934122','#ffffff','#39252b'],
    ['#ce4124','#8c251a','#ff9664','#fef2d9','#73311c','#462530','#29232d']
  ];
  const sample=(table,t,col=1)=>{
    let n=1;
    while(n<table.length-1&&table[n][0]<t)n++;
    const a=table[n-1],b=table[n],s=clamp((t-a[0])/(b[0]-a[0]));
    const va=a[col],vb=b[col],last=table[n-2]||a,next=table[n+1]||b;
    // Tangents damp at changes of direction to avoid sliding past a partner.
    const da=(vb-va)*(va-last[col])>0?(vb-last[col])/(b[0]-last[0]):0;
    const db=(vb-va)*(next[col]-vb)>0?(next[col]-va)/(next[0]-a[0]):0;
    return va+(vb-va)*smooth(s)+(b[0]-a[0])*s*(1-s)*(da*(1-s)-db*s);
  };
  // Absolute hand heights for the two separate games. The third value locks the palms.
  const claps=[
    [[8,0,0],[8.75,0,0],[9.4,0,0],[9.63,89,1],[9.99,94,1],[10.62,105,1],[10.92,0,0],
      [11.18,0,0],[11.5,128,1],[12.01,150,1],[12.55,134,1],[12.84,0,0],[13.45,0,0],[13.97,130,1],[14.44,148,1],[15,137,1]],
    [[9.8,0,0],[10.28,0,0],[10.73,92,1],[11.12,100,1],[11.98,122,1],[12.29,126,1],[12.49,0,0],
      [13.65,0,0],[14.07,144,1],[14.5,150,1],[14.8,143,1],[15,0,0]]
  ];
  const gestures=[
    [[8,64],[8.4,94],[8.62,165],[8.86,121],[9.22,159],[9.58,87],[10.66,100],[10.93,80],[11.45,120],[12.61,133],[13.04,57],[13.37,69],[13.83,112],[15,126]],
    [[8,61],[8.45,109],[8.78,129],[9.11,113],[9.28,137],[9.56,94],[10.65,103],[11.02,76],[11.49,118],[12.61,126],[13.14,61],[13.83,120],[15,128]],
    [[8.7,57],[10.11,62],[10.34,107],[10.62,88],[12.28,119],[12.75,73],[13.2,58],[13.72,113],[14.15,147],[14.92,90],[15,83]],
    [[8.7,58],[9.06,97],[9.45,174],[9.82,114],[10.27,103],[10.75,92],[12.3,124],[12.9,122],[13.35,123],[13.78,162],[14.13,145],[14.81,143],[15,79]]
  ];
  const bends=[
    [[8.7,0],[9.23,.05],[9.69,.34],[10.05,.32],[10.67,.06],[11.57,.08],[12.24,.03],[12.98,-.16],[13.6,.07],[15,.02]],
    [[8.7,0],[9.18,.05],[9.57,.29],[10.15,.28],[10.68,.01],[11.44,.04],[12.27,-.03],[13.08,-.15],[13.9,.03],[15,.03]],
    [[9,0],[10.65,.16],[11.75,.06],[12.36,.03],[12.95,.36],[13.22,.28],[13.73,.1],[14.4,.12],[15,.05]],
    [[8,.02],[9.45,-.07],[10.12,.15],[11.09,.09],[12,.01],[13.25,.03],[13.99,.09],[14.79,0],[15,-.1]]
  ];
  const road=918;
  const carEdge=new Path2D('M0 0 H1672 V941 H0 Z M910 844 L919 841 L923 814 Q924 803 940 800 L1042 782 L1089 735 Q1098 727 1128 726 L1112 715 L1308 712 L1326 724 L1352 734 L1360 758 L1385 761 L1387 847 L1352 868 L1300 875 L1291 917 L1217 917 L1205 878 L1032 884 L1021 917 L945 917 L933 878 L910 872Z');
  function ensemble(c,t) {
    const pos=outfits.map((_,i)=>sample(xKeys,t,i+1));
    c.save();c.clip(carEdge,'evenodd');
    for(let i=3;i>=0;i--)skater(c,i,t,pos);
    c.restore();
    for(const [at,pair,h] of [[9.63,0,89],[10.73,1,92],[11.5,0,128],[13.97,0,130],[14.07,1,144]]){
      const a=t-at;
      if(a<0||a>1.4)continue;
      const column=pair*2+1;
      const x=(sample(xKeys,at,column)+sample(xKeys,at,column+1))/2;
      c.save();c.translate(x,road-h);
      for(let k=0;k<5;k++){
        const q=k*.61-1.22,r=14+36*smooth(a/.42);
        c.globalAlpha=1-smooth(a/.55);
        c.rotate(q);path(c,'M0 -'+r+' v-13',k%2?'#f99916':'#fff4be',5);c.rotate(-q);
      }
      c.restore();
      if(at>11.4)burst(c,t,x,road-h,at);
    }
  }
  function skater(c,i,t,pos){
    const [coat,shade,trim,cloth,boot,cap,hair]=outfits[i];
    const ink=['#182942','#593342','#745954','#743024'][i],skin='#ffc594';
    const x=pos[i],partner=pos[i^1],right=i%2===0,group=i>>1;
    const lift=right?span(t,i===0?7.72:8.37,i===0?8.44:9.2):0;
    const sign=lift<.5?-1:1,back=sin(lift*PI);
    const walk=span(t,[1.85,2.17,3.14,4.01][i],[2.43,2.76,3.82,4.58][i])*(1-span(t,7.48+i*.11,8.5+i*.09));
    const phase=(t-[3.54,3.58,3.53,3.66][i])*PI/.715;
    const bounce=walk*3.5*cos(2*phase);
    const tip=i===2?span(t,13.6,14.16)*(1-span(t,14.69,14.99)):0;
    const bend=sample(bends[i],t);
    const scale=[.96,1.015,.985,1.018][i],lean=(bend+.06*walk)*(1-back);
    const delay=span(t,[7.86,7.9,8.66,8.6][i],[8.44,8.46,9.21,9.02][i]);
    const palm=sample(claps[group],t,2),handY=sample(gestures[i],t);
    const shoulderY=113+bounce+5*tip-14*abs(bend);
    const hip=74+bounce+6*tip-14*abs(bend);
    const shoulderX=lean*42;
    const e=sin(t*5.5+i);
    const P=(d,f,s,w=1.9)=>{if(f)path(c,d,f);if(s)path(c,d,s,w)};
    const point=(a,b)=>a+' '+b;
    function frame(x,y,r,paint){c.save();c.translate(x,y);c.rotate(r);paint();c.restore()}
    function fill(a,b,f1,f2){const g=c.createLinearGradient(a,-48,b,-42);g.addColorStop(0,f1);g.addColorStop(1,f2);return g}
    c.save();c.translate(x,road);
    dot(c,13,0,44,'#24173356',4.8);dot(c,35,2,58,'#1e36503c',3);
    c.scale(sign*scale,scale);
    const step=span(t,11.01,11.62)-span(t,12.49,13.04)+span(t,13.26,13.97);
    for(const k of [-1,1]){
      const phaseK=phase+(k===-1?PI:0);
      const fx=k*(10+step*6)*(1-walk)+35*sin(phaseK)*walk-(k<0?tip*19:0);
      const air=walk*12*Math.max(0,cos(phaseK))+(k<0?tip*22:0);
      const knee=fx*.49+5+air*.72;
      const a=point(fx,-air-5);
      const legs=i===0?'#254d73':i===3?'#f7dfc4':boot;
      const trousers=i===0||i===3;
      P('M'+point(6*k,-hip)+' Q'+point(knee,-42-air*.9)+' '+a,null,ink,trousers?20:14);
      P('M'+point(6*k,-hip)+' Q'+point(knee,-42-air*.9)+' '+a,null,k<0?(i===3?'#ccae90':i===0?'#1d3553':'#6c311e'):legs,trousers?17:11);
      frame(fx,-air-3,walk*.24*cos(phaseK)+tip*(k<0?.51:0),()=>{
        P('M-8 -8 L4 -8 Q8 -2 15 -3 Q20 1 15 3 L-8 3 Z',boot,'#572c24',1.5);
        P('M-8 2 L15 2',null,'#f2b56e',1.8);
        P('M-3 -6 l7 1 M0 -3 l6 0',null,'#fff0d7',1.2);
      });
    }
    if(i===1||i===2){
      const drift=-9*walk+3*sin(t*3);
      frame(0,-hip,.06*e,()=>{
        const h=hip-21;
        P('M-18 -3 Q-24 22 '+point(-33+drift,h)+' Q'+point(drift,h+11)+' '+point(29+drift,h-2)+' L16 -5Z',fill(-32,28,i===1?'#ebbfad':'#b8b6bc',cloth),shade,1.5);
        for(let l=-2;l<4;l++)P('M'+point(5*l,5)+' L'+point(8*l+drift,h+(l===0?5:0)),null,'#fff8e899',2);
        P('M'+point(-31+drift,h-6)+' Q'+point(drift,h+5)+' '+point(27+drift,h-8),null,'#fff8df',2.6);
      });
    }
    function sleeve(side){
      const active=side>0;
      const sx=shoulderX+side*(6+back*11),sy=-shoulderY;
      const swing=-sin(phase)*walk*side;
      const restX=side*13+34*swing+side*back*7;
      const restY=sy+51-15*swing*swing;
      const offer=clamp((handY-55)/47);
      const freeX=shoulderX+17+33*offer-27*clamp((handY-140)/32);
      let tx=active?restX+(freeX-restX)*delay:restX-delay*(5+18*abs(lean)+3*e);
      let ty=active?restY+(-handY-restY)*delay:restY-3*(1+e);
      if(active&&palm>0){
        // The two wrists solve for the same world-space point, including during a step.
        const target=abs(x-partner)*.5/scale-2.2;
        const level=sample(claps[group],t)/Math.max(.001,palm);
        tx+=palm*(target-tx);ty+=palm*(-level/scale-ty);
      }
      const dx=tx-sx,dy=ty-sy,len=Math.max(1,Math.hypot(dx,dy));
      const bias=Math.min(21,Math.sqrt(Math.max(0,31*31-len*len*.25)));
      const elbowX=(tx+sx)/2-side*dy/len*bias;
      const elbowY=(ty+sy)/2+side*dx/len*bias;
      const d='M'+point(sx,sy)+' L'+point(elbowX,elbowY)+' L'+point(tx*.88+elbowX*.12,ty*.88+elbowY*.12);
      P(d,null,ink,17.5);P(d,null,active?coat:shade,14.8);
      P('M'+point(sx,sy-3)+' L'+point(elbowX,elbowY-3),null,active?trim:'#fcdab34d',2.5);
      frame(tx,ty,active&&delay>.6?-.12:1.85,()=>{
        P('M-3 4 Q-7 0 -6 -5 L-4 -4 L-3 -12 Q0 -14 2 -11 L3 2 Q1 7 -3 4Z',skin,'#85432e',1.2);
      });
    }
    sleeve(-1);
    frame(0,-hip,lean,()=>{
      const hem=i===2?34:6;
      P('M-17 -51 Q-4 -59 13 -51 Q24 -29 19 -14 L'+point(22,hem)+' Q'+point(0,hem+7)+' '+point(-23,hem)+' L-19 -12 Q-24 -26 -17 -51Z',fill(-20,19,shade,coat),ink);
      P('M12 -48 L'+point(15,hem-1),null,trim,2.1);
      P('M-19 -13 L-10 -19 M-19 -11 L-10 -17',null,ink,1.3);
      if(i===0||i===2)for(let j=-35;j<hem;j+=13)P('M-19 '+j+' q16 6 37 0',null,'#202d492d',1.4);
      if(i===3)P('M-9 -51 Q-39 -47 -21 -24 L6 -41Z','#a92719',ink);
      for(let k=0;k<3;k++)dot(c,12,-27+k*10,1.2,'#f6c890');
    });
    sleeve(1);
    const neck=shoulderX+lean*26;
    frame(neck,-shoulderY-25,lean*.65-.1+e*.033,()=>{
      if(i===1||i===2){
        const flow=sin(t*6.3)*3+5*walk;
        P('M-6 -14 Q-18 -20 -23 2 Q'+point(-26-flow,16)+' '+point(-45-flow,24)+' Q-37 33 -24 27 L-28 32 Q-8 28 -5 7Z',hair,'#282030',1.5);
        P('M-9 -2 Q-25 22 '+point(-43-flow,19),null,hair,2.7);
      } else dot(c,-16,6,10,hair,12);
      dot(c,0,0,20.6,hair,22);
      if(back<.87){
        c.save();c.globalAlpha*=1-back;
        P('M0 -16 Q16 -18 19 -1 L23 3 L20 6 Q19 20 6 20 Q-8 21 -13 3Z',skin,'#793b2e',1.35);
        dot(c,-9,6,4.5,skin);dot(c,5,10,4.4,'#eb795b8c',2.3);
        if(palm>.55||sin(t*5.4+i)>.97)P('M8 3 q2 -4 5 0',null,'#352231',1.9);
        else dot(c,11,2,1.8,'#281f2b',2.6);
        P('M11 10 Q14 17 18 9 Q15 12 11 10','#92382a','#92382a',1.1);
        P('M-15 -7 Q6 -20 20 -5 L17 -17 L-3 -20Z',hair);
        c.restore();
      }
      if(i!==3){
        P('M-22 1 C-28 -28 2 -35 18 -18 L21 -9 Q2 -17 -22 1Z',cap,ink,1.5);
        if(i!==1)dot(c,-15,-24,7.1,cap);
        P('M-21 0 Q-4 -13 20 -8',null,i===1?'#68405a':'#cfa87d',6.2);
        P('M-21 -1 Q-4 -14 20 -9',null,cap,4.9);
      }else P('M-15 8 Q-27 -21 -6 -21 Q19 -26 23 -4 Q9 -3 3 -12 L-11 4Z',hair);
      P('M-19 18 Q-3 25 12 19 L14 26 Q-4 32 -21 25 Z',i===2?'#e7c6ae':coat,ink,1.35);
    });
    c.restore();
  }
})();
// One clock per spread. The film drives the book and the enlarged comparison.
function attachMotion(host,button,item) {
  const scene=host.closest('.scene');
  const pane=scene.querySelector('.left .picture');
  const dialog=document.getElementById('detail'),show=document.getElementById('show');
  const compare=dialog.querySelector('.compare');
  const video=document.createElement('video');
  video.className='film';
  video.controls=false;video.muted=true;video.defaultMuted=true;
  video.playsInline=true;video.setAttribute("webkit-playsinline","");video.setAttribute("x5-playsinline","");video.disablePictureInPicture=true;video.preload='metadata';
  video.hidden=true;video.setAttribute('aria-hidden','true');
  pane.append(video);
  const cast=scene.querySelector('.right .cast');
  const ctx=cast.getContext('2d');
  const large=document.createElement('canvas');
  large.className='cast';large.setAttribute('aria-hidden','true');show.append(large);
  const copy=large.getContext('2d');
  const second=button.cloneNode(true);
  compare.append(second);
  let running=false,started=false,done=false,closed=false,missing=false;
  let raf=0,clock=0,baseline=0,lastDraw=-1;
  const length=15;
  function state(name){
    button.setState(name);
    second.dataset.state=name;
    second.title=button.title;
    second.setAttribute('aria-label',button.title);
  }
  function mirror(){
    if(!dialog.open)return;
    const photo=!document.getElementById('photo').hidden;
    const src=photo?video:cast;
    large.hidden=photo?(!started||missing||video.readyState<2):false;
    if(large.hidden)return;
    const w=photo?video.videoWidth:cast.width,h=photo?video.videoHeight:cast.height;
    if(!w||!h)return;
    if(large.width!==w||large.height!==h){large.width=w;large.height=h}
    copy.clearRect(0,0,w,h);copy.drawImage(src,0,0);
  }
  function paint(){
    if(closed||!started)return;
    if(!missing) {
      if(video.readyState<2)return;
      video.hidden=false;
      clock=video.currentTime;
    }
    if(clock===lastDraw)return;
    lastDraw=clock;
    drawLake(ctx,clock);
    mirror();
  }
  function pause(){
    if(closed||!running)return;
    running=false;cancelAnimationFrame(raf);video.pause();paint();state('paused');
  }
  function end(){
    pause();done=true;state('ended');
  }
  function tick(){
    if(!running||closed)return;
    if(missing)clock=Math.min(length,(performance.now()-baseline)/1000);
    paint();
    if(missing&&clock>=length){end();return}
    raf=requestAnimationFrame(tick);
  }
  function fallback(){
    if(closed||missing)return;
    missing=true;video.hidden=true;
    baseline=performance.now()-1000*clock;
    if(running)state('playing');
  }
  function start(){
    if(done){
      clock=0;lastDraw=-1;done=false;
      if(!missing)video.currentTime=0;
    }
    started=running=true;state('playing');
    baseline=performance.now()-1000*clock;
    if(!missing)video.play().catch(err=>{if(err.name!=='AbortError')fallback()});
    tick();
  }
  video.onended=()=>{
    if(closed||missing||!running)return;
    end();
  };
  video.onerror=fallback;
  video.onloadeddata=video.onseeked=paint;
  video.src=item.clip;
  const toggle=()=>running?pause():start();
  const visibility=()=>{if(document.hidden)pause()};
  button.onclick=second.onclick=toggle;
  document.addEventListener('visibilitychange',visibility);
  dialog.addEventListener('compare',mirror);
  return ()=>{
    closed=true;cancelAnimationFrame(raf);
    dialog.removeEventListener('compare',mirror);
    document.removeEventListener('visibilitychange',visibility);
    video.onended=video.onerror=video.onloadeddata=video.onseeked=null;
    video.pause();video.removeAttribute('src');video.load();video.remove();
    second.remove();large.remove();
    drawLake(ctx,item.time);
  };
}
