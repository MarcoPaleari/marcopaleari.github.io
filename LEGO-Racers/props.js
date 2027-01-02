// Small tabletop objects, painted in the same overhead view as the track.
globalThis.drawProp = function(ctx, obj, scale) {
  if (!obj || !(obj.w > 0) || !(obj.h > 0)) return;
  const c = ctx;
  const round = (x,y,w,h,r,fill,stroke) => {
    r = Math.min(r,w/2,h/2);
    c.beginPath(); c.moveTo(x+r,y); c.lineTo(x+w-r,y);
    c.quadraticCurveTo(x+w,y,x+w,y+r); c.lineTo(x+w,y+h-r);
    c.quadraticCurveTo(x+w,y+h,x+w-r,y+h); c.lineTo(x+r,y+h);
    c.quadraticCurveTo(x,y+h,x,y+h-r); c.lineTo(x,y+r);
    c.quadraticCurveTo(x,y,x+r,y); c.closePath();
    if (fill) { c.fillStyle=fill; c.fill(); }
    if (stroke) { c.strokeStyle=stroke; c.lineWidth=1.2; c.stroke(); }
  };
  const poly = (pts,fill,stroke) => {
    c.beginPath(); c.moveTo(...pts[0]);
    for (let i=1;i<pts.length;i++) c.lineTo(...pts[i]);
    c.closePath(); c.fillStyle=fill; c.fill();
    if(stroke){c.strokeStyle=stroke;c.lineWidth=1.2;c.stroke();}
  };
  const line = (pts,color,width=1) => {
    c.beginPath(); c.moveTo(...pts[0]);
    for(let i=1;i<pts.length;i++) c.lineTo(...pts[i]);
    c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';c.lineJoin='round';c.stroke();
  };
  const grad = (a,b) => {
    const g=c.createLinearGradient(0,0,85,65);
    g.addColorStop(0,a);g.addColorStop(1,b);return g;
  };
  const star = (x,y,r,col) => {
    const p=[];
    for(let i=0;i<10;i++){
      const a=-Math.PI/2+i*Math.PI/5, d=i%2?r*.43:r;
      p.push([x+Math.cos(a)*d,y+Math.sin(a)*d]);
    }
    poly(p,col);
  };
  c.save();
  if(obj.type==='wall'){c.restore();return}
  if(obj.type==='chair'||obj.type==='table'){
    for(const l of World.legs(obj))round(l.x-.14,l.y-.14,.28,.28,.04,'#fff0c1');
    c.restore();return;
  }
  c.translate(obj.x,obj.y);
  if(obj.type==='ramp'){
    const w=obj.w,h=obj.h;
    round(-w/2,-h/2,w,h,.03,'#cda577','#795837');
    round(-w*.36,-h/2,w*.13,h,.02,'#e6c591');
    line([[-w*.22,h*.15],[w*.22,h*.15]],'#765034',.07);
    line([[w*.04,-h*.03],[w*.22,h*.15],[w*.04,h*.33]],'#765034',.07);
    const bonus=World.rampBonus(obj.jump,obj.heightCm);
    if(bonus>0){
      round(-w*.27,-h*.43,w*.54,h*.28,.02,'#f0dcb0');
      const label=document.createElement('canvas');label.width=256;label.height=96;
      RampInk.draw(label.getContext('2d'),bonus);
      c.save();c.translate(-w*.32,0);c.rotate(Math.PI/2);
      c.drawImage(label,-h*.31,-w*.16,h*.62,w*.32);c.restore();
    }
    c.restore();return;
  }
  if(obj.type==='blocks'){
    const r=Math.min(obj.w,obj.h)/2;
    c.scale(r,r);
    for(const [rad,color] of [[1,'#e43b2c'],[.93,'#fff0df'],[.82,'#e23d2e'],[.75,'#ffca28']]){
      c.beginPath();c.arc(0,0,rad,0,Math.PI*2);c.fillStyle=color;c.fill();
    }
    for(let i=0;i<7;i++){
      const a=i*Math.PI*2/7;
      c.save();c.translate(.46*Math.cos(a),.46*Math.sin(a));c.rotate(a+.4);
      round(-.21,-.11,.42,.22,.025,['#3688ca','#5cae56','#f26430','#ffe8a6'][i%4],'#a35422');c.restore();
    }
    c.restore();return;
  }
  if(obj.type==='bridge'){
    c.fillStyle='#ffdc7344';c.fillRect(-obj.w/2,-obj.h/2,obj.w,obj.h);
    for(const sign of [-1,1])line([[-obj.w/2,sign*obj.h/2],[obj.w/2,sign*obj.h/2]],'#ffdd8a',.09);
    c.restore();return;
  }
  if(!['book','box','brick','pencil'].includes(obj.type)){
    round(-obj.w/2,-obj.h/2,obj.w,obj.h,['clay','bear','ball'].includes(obj.type)?obj.h/2:.09,({stack:'#2775a2',bear:'#be8952',clay:'#fed63c',ball:'#df4538',game:'#204e70'})[obj.type]||'#c68c51');c.restore();return;
  }
  if(obj.type==='pencil'){
    const vertical=obj.h>obj.w;
    if(vertical)c.rotate(Math.PI/2);
    const w=vertical?obj.h:obj.w, h=vertical?obj.w:obj.h;
    c.scale(w/120,h/24); c.translate(-60,-12);
    round(2,5,116,18,5,'rgba(48,27,15,.25)');
    poly([[2,12],[21,3],[108,3],[108,20],[21,20]],'#d49a60','#885624');
    poly([[2,12],[9,9],[9,15]],'#33343a');
    poly([[20,3],[105,3],[105,9],[21,9]],'#ffe276');
    poly([[21,9],[105,9],[105,15],[21,15]],'#f6ba20');
    poly([[21,15],[105,15],[105,20],[21,20]],'#cf8510');
    line([[24,5],[101,5]],'#fff1a7',1.5);
    round(103,3,7,17,1,'#aeb4bb','#747b81');
    round(110,3,9,17,3,'#e47e82','#a94c53');
  } else {
    c.scale(obj.w/100,obj.h/64); c.translate(-50,-32);
    if(obj.type==='book'){
      round(4,5,95,59,5,'rgba(43,26,17,.28)');
      round(2,2,94,58,4,'#173766','#152b50');
      round(8,5,85,51,2,'#e8d8ae');
      for(let y=53;y<58;y+=2)line([[12,y],[90,y]],'#bba77e',.7);
      round(2,0,94,52,4,grad('#4385cb','#183c81'),'#183665');
      round(3,1,9,50,2,'#225793');
      line([[14,5],[89,5],[92,8]],'#78ade1',1.4);
      line([[18,44],[87,44]],'#b6d2e7',1);
      star(49,23,14,'#ffdf78');star(73,15,5,'#fff0ae');
      star(28,16,4,'#ffe596');star(76,34,4,'#ffe596');
      c.fillStyle='#b9dbed';
      for(const [x,y] of [[35,33],[62,8],[65,38],[84,24]]){c.beginPath();c.arc(x,y,1.3,0,Math.PI*2);c.fill();}
      if(obj.theme==='cars'){
        round(27,13,44,22,6,'#ffd484','#643b2c');
        for(const x of [32,59])for(const y of [10,33])round(x,y,9,5,2,'#303034');
      }else if(obj.theme==='atlas'){
        for(const x of [25,49,73])line([[x,10],[x-8,25],[x+5,38]],'#8bd0ad',2);
      }else if(obj.theme==='brother-record'){
        round(18,9,65,35,2,'#f3e7c4');
        for(const y of [16,23,30,37])line([[24,y],[77,y]],'#67959a',1);
        line([[48,34],[69,18]],'#b34b38',2);
      }
    } else if(obj.type==='box'){
      round(4,6,95,58,4,'rgba(52,30,13,.28)');
      round(2,2,94,58,3,'#99613b','#704629');
      poly([[3,4],[91,4],[95,47],[6,47]],grad('#e5b678','#bf8249'),'#9d663b');
      poly([[6,47],[95,47],[94,58],[4,58]],'#a76c3d');
      line([[7,46],[92,46]],'#f0c58c',1.5);
      line([[49,5],[49,45]],'#8b5a32',1.4);
      poly([[41,3],[57,3],[58,47],[42,47]],'#eec58a');
      poly([[42,47],[58,47],[58,58],[42,58]],'#cb985c');
      line([[44,7],[44,41]],'#f9dba4',1.4);
      line([[9,11],[19,11]],'#a16b40',1);
      if(obj.theme==='garage'){
        round(8,12,25,24,2,'#ffedc1','#98683d');
        for(const y of [19,26])line([[12,y],[28,y]],'#98683d',1.5);
      }
      if(obj.theme==='brother-bag'){
        round(3,3,93,56,8,'#405e60','#294647');
        for(const x of [24,71])round(x,4,7,54,2,'#997853');
        round(9,34,13,16,2,'#cfa665');
      }
    } else if(obj.type==='brick'){
      const green=obj.color==='green'||obj.color==='verde'||obj.color==='#28a64b'||obj.color==='#2ecc71';
      const dark=green?'#176332':'#921b1c', mid=green?'#29a453':'#e52d26';
      const light=green?'#70d681':'#ff7760';
      round(5,7,94,56,5,'rgba(45,24,16,.3)');
      round(2,5,94,55,4,dark);
      round(2,1,94,52,4,grad(light,mid),dark);
      line([[7,5],[90,5]],light,2);
      for(let y of [15,37])for(let x of [18,38,58,78]){
        c.beginPath();c.ellipse(x,y+2,7.8,7.5,0,0,Math.PI*2);c.fillStyle=dark;c.fill();
        c.beginPath();c.ellipse(x,y,7.5,7,0,0,Math.PI*2);c.fillStyle=mid;c.fill();
        c.strokeStyle=dark;c.lineWidth=1;c.stroke();
        c.beginPath();c.arc(x,y,5,-2.8,-1.2);c.strokeStyle=light;c.lineWidth=1.8;c.stroke();
      }
    }
  }
  c.restore();
};
