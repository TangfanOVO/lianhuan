

(function(){
  var RM = false;
  try{ RM = matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  var G = window.gsap || null;
  if(G){ try{ G.defaults({overwrite:'auto', force3D:true}); }catch(e){} }
  var SOFT='back.out(1.1)', POP='back.out(1.7)', OUT='power3.out', EIN='power2.in';

   
  var css = ''
    + '.drawer{transition:transform .3s cubic-bezier(.22,.61,.36,1) !important}'
    + '.drawer:not(.open){transition:transform .22s cubic-bezier(.4,0,1,1) !important}'
    + '.drawer-mask{transition:opacity .24s cubic-bezier(.22,.61,.36,1) !important}'
     
    + '.qhua{display:inline-block;width:22px;height:22px;vertical-align:-4px;'
    +   'animation:qhuaSpin 3.2s linear infinite}'
    + '.qhua line{stroke:currentColor;stroke-width:2.6;stroke-linecap:round;transform-origin:12px 12px;'
    +   'animation:qhuaPulse 1.4s ease-in-out infinite}'
    + '.qhua line:nth-child(2n){animation-delay:.18s}'
    + '.qhua line:nth-child(3n){animation-delay:.36s}'
    + '.qhua line:nth-child(4n){animation-delay:.54s}'
    + '@keyframes qhuaSpin{to{transform:rotate(360deg)}}'
    + '@keyframes qhuaPulse{0%,100%{opacity:.35}50%{opacity:1}}'
    + '@media (prefers-reduced-motion:reduce){'
    +   '.qhua{animation:none}.qhua line{animation:none;opacity:.8}'
    +   '.drawer,.drawer-mask{transition-duration:.12s !important}}';
  try{
    var st = document.createElement('style'); st.id='qm-style'; st.textContent=css;
    document.head.appendChild(st);
  }catch(e){}

  var QM = {};

   
  QM.flowerHTML = function(size){
    var s = size||22, L=[], r1=4.4, r2=10.4;
    for(var i=0;i<12;i++){
      var a = i*Math.PI/6;
      L.push('<line x1="'+(12+r1*Math.cos(a)).toFixed(2)+'" y1="'+(12+r1*Math.sin(a)).toFixed(2)
        +'" x2="'+(12+r2*Math.cos(a)).toFixed(2)+'" y2="'+(12+r2*Math.sin(a)).toFixed(2)+'"/>');
    }
    return '<svg class="qhua" style="width:'+s+'px;height:'+s+'px" viewBox="0 0 24 24" fill="none">'+L.join('')+'</svg>';
  };

  

  QM.watchFeed = function(container, isMine){
    if(RM || !G || !container) return null;
    var pending=[], t=null;
    var mo = new MutationObserver(function(muts){
      for(var i=0;i<muts.length;i++){
        var ns = muts[i].addedNodes;
        for(var j=0;j<ns.length;j++){
          var n = ns[j];
          if(n.nodeType===1 && !n.__qmSkip) pending.push(n);
        }
      }
      if(t) return;
      t = setTimeout(function(){
        t=null; var batch=pending.splice(0);
        if(batch.length>8) batch=batch.slice(-8);    
        for(var k=0;k<batch.length;k++){
          var n=batch[k], mine=false;
          try{ mine = !!(isMine && isMine(n)); }catch(e){}
          try{
            G.fromTo(n,
              {y:mine?6:10, scale:mine?.97:.96, opacity:0,
               transformOrigin: mine?'100% 100%':'0% 100%'},
              {y:0, scale:1, opacity:1, duration:mine?.22:.26, ease:SOFT,
               delay:k*.048, clearProps:'transform,opacity'});
          }catch(e){}
        }
      }, 16);
    });
    mo.observe(container, {childList:true});
    return mo;
  };

   
  QM.pageIn = function(el, dir){
    if(RM || !G || !el) return;
    try{ G.fromTo(el, {x:14*(dir||1), opacity:0}, {x:0, opacity:1, duration:.2, ease:OUT, clearProps:'transform,opacity'}); }catch(e){}
  };

   
  QM.bindSend = function(btn){
    if(RM || !G || !btn || btn.__qmSend) return; btn.__qmSend=1;
    btn.addEventListener('click', function(){
      try{
        G.timeline()
          .to(btn, {scale:.9, duration:.09, ease:'power2.in'})
          .to(btn, {scale:1, duration:.32, ease:POP});
      }catch(e){}
    }, true);
  };

   
  QM.sheetIn = function(scrim, panel){
    if(RM || !G) return;
    try{
      if(scrim) G.fromTo(scrim, {opacity:0}, {opacity:1, duration:.24, ease:OUT});
      if(panel) G.fromTo(panel, {y:26, opacity:0}, {y:0, opacity:1, duration:.42, ease:SOFT, clearProps:'transform,opacity'});
    }catch(e){}
  };

   
  QM.popIn = function(el){
    if(RM || !G || !el) return;
    try{ G.fromTo(el, {scale:.92, opacity:0, transformOrigin:'50% 100%'},
      {scale:1, opacity:1, duration:.32, ease:POP, clearProps:'transform,opacity'}); }catch(e){}
  };

   
  QM.swapText = function(el, txt){
    if(!el){ return; }
    if(RM || !G){ el.textContent=txt; return; }
    try{
      G.timeline()
        .to(el, {y:-7, opacity:0, duration:.13, ease:EIN,
                 onComplete:function(){ el.textContent=txt; }})
        .fromTo(el, {y:7, opacity:0}, {y:0, opacity:1, duration:.18, ease:OUT, clearProps:'transform,opacity'});
    }catch(e){ el.textContent=txt; }
  };

  window.QM = QM;
})();
