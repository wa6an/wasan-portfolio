/* Shared behaviour: language switching (EN/AR, LTR/RTL) and the neural-field canvas. */
(function(){
  var KEY='wa-lang';
  function getLang(){try{return localStorage.getItem(KEY)||'en'}catch(e){return 'en'}}
  function saveLang(l){try{localStorage.setItem(KEY,l)}catch(e){}}

  function apply(lang){
    var root=document.documentElement;
    root.lang=lang;root.dir=lang==='ar'?'rtl':'ltr';
    document.querySelectorAll('[data-ar]').forEach(function(el){
      if(el.dataset.en===undefined)el.dataset.en=el.innerHTML;
      el.innerHTML=lang==='ar'?el.dataset.ar:el.dataset.en;
    });
    document.querySelectorAll('[data-ar-label]').forEach(function(el){
      if(el.dataset.enLabel===undefined)el.dataset.enLabel=el.getAttribute('aria-label')||'';
      el.setAttribute('aria-label',lang==='ar'?el.dataset.arLabel:el.dataset.enLabel);
    });
    document.querySelectorAll('[data-ar-ph]').forEach(function(el){
      if(el.dataset.enPh===undefined)el.dataset.enPh=el.placeholder||'';
      el.placeholder=lang==='ar'?el.dataset.arPh:el.dataset.enPh;
    });
    document.querySelectorAll('.lang').forEach(function(b){
      b.textContent=lang==='ar'?'English':'العربية';
      b.setAttribute('aria-label',lang==='ar'?'Switch to English':'التبديل إلى العربية');
    });
    if(document.body.dataset.titleAr){
      if(!document.body.dataset.titleEn)document.body.dataset.titleEn=document.title;
      document.title=lang==='ar'?document.body.dataset.titleAr:document.body.dataset.titleEn;
    }
    document.dispatchEvent(new CustomEvent('langchange',{detail:lang}));
  }
  window.WA={lang:getLang,t:function(en,ar){return getLang()==='ar'?ar:en},apply:apply};
  document.addEventListener('click',function(e){
    var b=e.target.closest('.lang');if(!b)return;
    var next=getLang()==='ar'?'en':'ar';saveLang(next);apply(next);
  });
  apply(getLang());

  /* Neural field: layered nodes with weighted edges and travelling activation pulses. */
  window.WA.neural=function(canvas,opts){
    opts=opts||{};
    var ctx=canvas.getContext('2d'),nodes=[],edges=[],pulses=[],W=0,H=0,dpr=1,raf=0;
    var still=window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches;
    function rnd(a){var x=Math.sin(a*9301+49297)*233280;return x-Math.floor(x)}
    function build(){
      var r=canvas.getBoundingClientRect();W=r.width;H=r.height;dpr=Math.min(window.devicePixelRatio||1,2);
      canvas.width=W*dpr;canvas.height=H*dpr;ctx.setTransform(dpr,0,0,dpr,0,0);
      nodes=[];edges=[];pulses=[];
      var layers=opts.layers||[5,8,10,8,4],L=layers.length,seed=1;
      layers.forEach(function(n,li){
        for(var i=0;i<n;i++){
          var x=W*(0.08+0.84*li/(L-1))+(rnd(seed++)-.5)*W*0.04;
          var y=H*(0.5+(i-(n-1)/2)*(0.82/Math.max(n,6)))+(rnd(seed++)-.5)*H*0.05;
          nodes.push({x:x,y:y,l:li,a:rnd(seed++)*0.6,r:2+rnd(seed++)*2.4});
        }
      });
      nodes.forEach(function(a,ia){nodes.forEach(function(b,ib){
        if(b.l===a.l+1&&rnd(ia*31+ib*7)<0.55)edges.push({a:ia,b:ib,w:rnd(ia*13+ib)});
      })});
    }
    function frame(t){
      ctx.clearRect(0,0,W,H);
      edges.forEach(function(e){
        var A=nodes[e.a],B=nodes[e.b];
        ctx.strokeStyle='rgba(56,189,248,'+(0.05+e.w*0.13)+')';ctx.lineWidth=0.6+e.w*0.8;
        ctx.beginPath();ctx.moveTo(A.x,A.y);ctx.lineTo(B.x,B.y);ctx.stroke();
      });
      if(!still&&Math.random()<0.18&&pulses.length<40){
        var start=edges[(Math.random()*edges.length)|0];if(start&&nodes[start.a].l===0)pulses.push({e:start,p:0});
        else if(start)pulses.push({e:start,p:0});
      }
      pulses=pulses.filter(function(p){
        p.p+=0.012;var A=nodes[p.e.a],B=nodes[p.e.b];
        var x=A.x+(B.x-A.x)*p.p,y=A.y+(B.y-A.y)*p.p;
        var g=ctx.createRadialGradient(x,y,0,x,y,9);g.addColorStop(0,'rgba(125,211,252,.9)');g.addColorStop(1,'rgba(56,189,248,0)');
        ctx.fillStyle=g;ctx.beginPath();ctx.arc(x,y,9,0,7);ctx.fill();
        if(p.p>=1){B.a=1;var nxt=edges.filter(function(e){return e.a===p.e.b});if(nxt.length&&Math.random()<0.7)pulses.push({e:nxt[(Math.random()*nxt.length)|0],p:0});return false}
        return true;
      });
      nodes.forEach(function(n){
        n.a=Math.max(0.15,n.a*0.985);
        ctx.fillStyle=n.l%2?'rgba(139,92,246,'+(0.35+n.a*0.65)+')':'rgba(56,189,248,'+(0.35+n.a*0.65)+')';
        ctx.beginPath();ctx.arc(n.x,n.y,n.r+n.a*1.6,0,7);ctx.fill();
        if(n.a>0.5){ctx.strokeStyle='rgba(248,250,252,'+(n.a-0.5)+')';ctx.lineWidth=1;ctx.beginPath();ctx.arc(n.x,n.y,n.r+5,0,7);ctx.stroke()}
      });
      if(!still)raf=requestAnimationFrame(frame);
    }
    var ro=new ResizeObserver(function(){cancelAnimationFrame(raf);build();frame(0)});ro.observe(canvas);
    document.addEventListener('visibilitychange',function(){cancelAnimationFrame(raf);if(!document.hidden&&!still)raf=requestAnimationFrame(frame)});
  };
})();
