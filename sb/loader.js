/* Chololoy® Sitebuilder loader — sb/loader.js  (loaded by the Site HTML snippet, only on /nuevo-* pages or in builder Preview)
   1. waits for the builder to render the page's native elements, reads them (texts / images / buttons), grouped by "[page · N]" anchor notes
   2. injects the coded design (sb/<page>.js: css + html of the GitHub site, EN+ES) and binds the native content into it
      (only where Kristina changed something: unchanged text/photo/button keeps the original markup, srcset and links)
   3. runs the original theme scripts (sb/runtime.js) which hide the builder layer and handle EN/ES, recipes #r-slug, menus, effects
   Debug: ?chl=debug   Kill switch: ?chl=off  */
(function(){
'use strict';
var W=window,D=document,H=D.documentElement;
if(W.__chlSbLoaded)return;W.__chlSbLoaded=1;
var CFG=W.__CHL_SB||{},BASE=CFG.base||'https://edubikes.github.io/chololoy-prueba/sb/',V=CFG.v||'1';
var ROUTES=CFG.routes||{},PAGES={};for(var r in ROUTES){if(ROUTES[r]!=='home'||!PAGES.home||r==='/')PAGES[ROUTES[r]]=r;}
var DEBUG=/[?&]chl=debug/.test(location.search);
var ANCH=/^\s*\[\s*([a-z]+)\s*[\u00b7.:|\-\u2013]\s*([a-z0-9]+)\s*\]/i;
var key=CFG.key||null,IFRAME=!!CFG.iframe,STATS={texts:0,buttons:0,images:0,groups:0,natives:0};
W.__chlSbStats=STATS;
function log(){if(DEBUG&&W.console)console.log.apply(console,['[chl-sb]'].concat([].slice.call(arguments)))}
function qsa(s,c){return [].slice.call((c||D).querySelectorAll(s))}
/* ---- favicon: Chololoy chef instead of the HostGator gator.
   Chrome keeps the icon it picked from the builder's original <head> even after document.open/write, so the chef icon is
   (re)applied by DOM changes: now, and again from the rewritten page (see render) on load and a few times afterwards. ---- */
var FAVSITE='https://edubikes.github.io/chololoy-prueba/';
var FAVICON_JS='(function(){var S="'+FAVSITE+'",F=[["icon","image/png",S+"assets/favicon-48.png?v=1","48x48"],["icon","image/png",S+"assets/favicon-32.png?v=1","32x32"],["shortcut icon","image/x-icon",S+"favicon.ico?v=1",""],["apple-touch-icon","",S+"apple-touch-icon.png?v=1",""]];'+
 'function set(){try{var d=document,h=d.head;if(!h)return;var sel=\'link[rel~="icon"],link[rel*="apple-touch-icon"]\';'+
 'var all=[].slice.call(h.querySelectorAll(sel)),extra=all.filter(function(l){return !F.some(function(f){return l.getAttribute("href")===f[2]})});'+
 'var missing=F.filter(function(f){return !all.some(function(l){return l.getAttribute("href")===f[2]&&l.getAttribute("rel")===f[0]})});'+
 'if(!extra.length&&!missing.length)return;extra.forEach(function(l){l.parentNode.removeChild(l)});'+
 'missing.forEach(function(f){var l=d.createElement("link");l.setAttribute("rel",f[0]);if(f[1])l.setAttribute("type",f[1]);if(f[3])l.setAttribute("sizes",f[3]);l.setAttribute("href",f[2]);h.appendChild(l)})}catch(e){}}'+
 'set();document.addEventListener("DOMContentLoaded",set);window.addEventListener("load",set);[300,1200,3000,6000].forEach(function(t){setTimeout(set,t)});'+
 'try{new MutationObserver(set).observe(document.documentElement,{childList:true,subtree:true})}catch(e){}})();';
function setFavicon(){try{(0,eval)(FAVICON_JS)}catch(e){}}
function script(src,cb){var s=D.createElement('script');s.src=src;s.onload=cb;s.onerror=function(){bail('cannot load '+src)};D.head.appendChild(s)}
function bail(m){log('bail:',m);STATS.error=m;H.classList.remove('chl-pre')}
function setViewport(){
  if(IFRAME)return;
  var m=D.querySelector('meta[name=viewport]');
  if(!m){m=D.createElement('meta');m.setAttribute('name','viewport');D.head.appendChild(m)}
  m.setAttribute('content','width=device-width, initial-scale=1');
}
/* ---------------- native (builder) elements ---------------- */
function natEls(){
  var root=D.querySelector('.main-sections-container')||D.getElementById('body-element');
  if(!root)return [];
  return qsa('.design-element.is-section-child',root).filter(function(e){
    if(e.closest('.header-section,.footer-section,.header-element.section-element,.footer-element.section-element'))return false;
    var p=e.parentElement&&e.parentElement.closest('.design-element.is-section-child');return !p;
  });
}
function kind(e){var c=e.classList;if(c.contains('skin-button-element'))return 'button';if(c.contains('image-element'))return 'image';if(c.contains('has-text'))return 'text';return null}
function lines(el){
  var out=[],cur='';
  (function walk(n){
    for(var c=n.firstChild;c;c=c.nextSibling){
      if(c.nodeType===3){cur+=c.nodeValue;continue}
      if(c.nodeType!==1)continue;
      var t=c.tagName;
      if(t==='BR'){out.push(cur);cur='';continue}
      if(t==='SCRIPT'||t==='STYLE')continue;
      var blk=/^(DIV|P|LI|H[1-6]|UL|OL|BLOCKQUOTE|PRE|TR|SECTION)$/.test(t);
      if(blk&&cur.trim()){out.push(cur);cur=''}
      walk(c);
      if(blk&&cur.trim()){out.push(cur);cur=''}
    }
  })(el);
  if(cur.trim())out.push(cur);
  return out.map(function(s){return s.replace(/[\s\u00a0]+/g,' ').trim()}).filter(Boolean);
}
function textOf(e){return lines(e.querySelector('.rich-text-content')||e)}
function btnOf(e){var a=e.querySelector('a[href]'),c=e.querySelector('.rich-text-content'),h=a?(a.getAttribute('href')||''):'';h=h.replace(/^https?:\/\/(mailto:|tel:)/i,'$1');return {href:h,target:a?a.getAttribute('target'):'',label:(c?lines(c):lines(e)).join(' ')}}
function imgOf(e){
  var i=e.querySelector('img'),src=i?(i.getAttribute('src')||i.currentSrc||''):'';
  if(!src){var b=e.querySelector('[style*="background-image"]');if(b){var m=/url\(["']?([^"')]+)/.exec(b.style.backgroundImage);if(m)src=m[1]}}
  return {src:src,alt:i?(i.getAttribute('alt')||''):''};
}
function readNatives(){
  var W0=W.pageYOffset||0;
  var items=natEls().map(function(e){
    var k=kind(e);if(!k)return null;
    var r=e.getBoundingClientRect(),sec=e.closest('.section-element');
    var sr=sec?sec.getBoundingClientRect():r;
    var L=k==='text'?textOf(e):null,anch=!!(L&&L.length&&ANCH.exec(L[0]));
    return {e:e,k:k,top:Math.round(r.top+W0),left:Math.round(r.left),sec:sec,secTop:Math.round(sr.top+W0),anch:anch};
  }).filter(Boolean);
  var bySec=[];items.forEach(function(x){var g=bySec.find(function(b){return b.sec===x.sec});if(!g){g={sec:x.sec,secTop:x.secTop,list:[]};bySec.push(g)}g.list.push(x)});
  bySec.sort(function(a,b){return a.secTop-b.secTop});
  var els=[];
  bySec.forEach(function(g){
    g.list.sort(function(a,b){return Math.abs(a.top-b.top)<12?a.left-b.left:a.top-b.top});
    var anchs=g.list.filter(function(x){return x.anch});
    if(g.sec&&anchs.length===1){els.push(anchs[0]);g.list.forEach(function(x){if(x!==anchs[0])els.push(x)})}
    else{g.list.forEach(function(x){els.push(x)})}
  });
  var groups={},cur=null,page=null,n=0;
  els.forEach(function(x){
    if(x.k==='text'){
      var L=textOf(x.e),m=L.length&&ANCH.exec(L[0]);
      if(m){var pk=m[1].toLowerCase();if(!page)page=pk;cur=(pk===page)?(groups[m[2].toLowerCase()]={texts:[],images:[],buttons:[]}):null;n++;return}
      if(cur){cur.texts.push(L);n++}return;
    }
    if(!cur)return;n++;
    if(x.k==='image')cur.images.push(imgOf(x.e));else cur.buttons.push(btnOf(x.e));
  });
  return {page:page,groups:groups,count:n,raw:els.length};
}
function waitNatives(cb){
  if(IFRAME)return cb({page:null,groups:{},count:0,raw:0});
  var last=-1,same=0,t0=Date.now();
  (function tick(){
    var n=readNatives();
    if(n.count>0&&n.count===last){if(++same>=2)return cb(n)}else same=0;
    last=n.count;
    if(Date.now()-t0>7000)return cb(n);
    setTimeout(tick,150);
  })();
}
/* ---------------- binding ---------------- */
function N(s){return (s||'').replace(/[\u2018\u2019\u02bc\u2032\u0060]/g,"'").replace(/[\u201c\u201d\u2033]/g,'"').replace(/[\u2013\u2014]/g,'-').replace(/[\s\u00a0]+/g,'').toLowerCase()}
function linkify(el){
  var w=D.createTreeWalker(el,4),ns=[];while(w.nextNode())ns.push(w.currentNode);
  var re=/([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})|(\(?\b\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}\b)/ig;
  ns.forEach(function(n){
    if(n.parentNode&&n.parentNode.closest&&n.parentNode.closest('a'))return;
    var s=n.nodeValue;re.lastIndex=0;if(!re.test(s))return;re.lastIndex=0;
    var f=D.createDocumentFragment(),last=0,m;
    while((m=re.exec(s))){f.appendChild(D.createTextNode(s.slice(last,m.index)));var a=D.createElement('a');a.href=m[1]?'mailto:'+m[1]:'tel:'+m[0].replace(/\D/g,'');a.textContent=m[0];f.appendChild(a);last=re.lastIndex}
    f.appendChild(D.createTextNode(s.slice(last)));n.parentNode.replaceChild(f,n);
  });
}
function setText(el,t,hadLinks){
  if(el.querySelector('svg,img,i,[class*=icon],[class*=arrow]')){
    var w=D.createTreeWalker(el,4),tn=[];while(w.nextNode())tn.push(w.currentNode);
    tn=tn.filter(function(n){return n.nodeValue.trim()});
    tn.forEach(function(n,i){n.nodeValue=i?'':t});
    if(!tn.length)el.appendChild(D.createTextNode(t));
  }else el.textContent=t;
  if(hadLinks)linkify(el);
}
function scopes(root,lang){var s=qsa('.chl-l[data-l="'+lang+'"]',root);qsa('template[data-l="'+lang+'"]',root).forEach(function(t){s.push(t.content)});return s}
function find(scs,sel){var o=[];scs.forEach(function(s){o=o.concat(qsa(sel,s))});return o}
function slotList(scs,attr,g){var o=[];find(scs,'['+attr+'^="'+g+':"]').forEach(function(e){o[+e.getAttribute(attr).split(':')[1]]=e});return o}
function swapImg(t,src){
  t.removeAttribute('srcset');t.removeAttribute('sizes');t.setAttribute('src',src);t.removeAttribute('loading');
  var p=t.parentNode;if(p&&p.tagName==='PICTURE')qsa('source',p).forEach(function(s){p.removeChild(s)});
}
function bind(root,nat,done){
  var pend=1,over=false;function fin(){if(--pend===0&&!over){over=true;clearTimeout(to);done()}}
  var to=setTimeout(function(){if(!over){over=true;done()}},2500);
  var S={en:scopes(root,'en'),es:scopes(root,'es')};
  Object.keys(nat.groups).forEach(function(g){
    var G=nat.groups[g];STATS.groups++;
    /* texts: normally 1st block = EN, 2nd = ES; but the language of each block is checked against the design's own lines
       (the separate MOBILE layout may stack the blocks in another order) */
    function defs(lang,attr){var o={};slotList(S[lang],attr,g).forEach(function(e){if(!e)return;var l=e.hasAttribute('data-sbcard')?e.querySelector('[data-sblabel]'):e;if(l)o[N(l.textContent)]=1});return o}
    var dEN=defs('en','data-sbt'),dES=defs('es','data-sbt');
    function sc(block,d){return block?block.filter(function(l){return d[N(l)]}).length:0}
    var TB=G.texts.slice(0,2);
    if(TB.length===2&&(sc(TB[0],dES)-sc(TB[0],dEN))+(sc(TB[1],dEN)-sc(TB[1],dES))>0)TB=[TB[1],TB[0]];
    ['en','es'].forEach(function(lang,li){
      var block=TB[li];if(!block)return;
      var els=slotList(S[lang],'data-sbt',g);
      for(var i=0;i<els.length&&i<block.length;i++){
        var el=els[i];if(!el)continue;
        if(N(block[i])!==N(el.textContent)){setText(el,block[i],!!el.querySelector('a[href^="mailto:"],a[href^="tel:"]'));STATS.texts++}
      }
    });
    /* buttons: first the EN ones, then the ES ones (counts come from the design) */
    var bEN=slotList(S.en,'data-sbb',g),bES=slotList(S.es,'data-sbb',g);
    var lEN=defs('en','data-sbb'),lES=defs('es','data-sbb'),qEN=[],qES=[];
    G.buttons.forEach(function(nb,i){
      var k=N(nb.label),lang=(lEN[k]&&!lES[k])?'en':(lES[k]&&!lEN[k])?'es':(i<bEN.length?'en':'es');
      (lang==='en'?qEN:qES).push(nb);
    });
    var pairs=[];qEN.forEach(function(nb,i){pairs.push([bEN[i],nb])});qES.forEach(function(nb,i){pairs.push([bES[i],nb])});
    pairs.forEach(function(pr){
      var a=pr[0],nb=pr[1];if(!a)return;
      var lab=a.hasAttribute('data-sbcard')?a.querySelector('[data-sblabel]'):a;
      if(lab&&nb.label&&N(nb.label)!==N(lab.textContent)){setText(lab,nb.label,false);STATS.buttons++}
      if(!nb.href)return;
      var u;try{u=new URL(nb.href,location.href)}catch(e){return}
      var p=a.getAttribute('data-p'),cur=a.getAttribute('href')||'';
      if(p){
        var exp=(PAGES[p]||'').toLowerCase(),path=u.pathname.replace(/\/+$/,'').toLowerCase();
        if(exp&&(path===exp||path.slice(-exp.length)===exp))return;
      }else{
        if(N(nb.href)===N(cur))return;
        try{if(new URL(cur,location.href).href===u.href)return}catch(e){}
      }
      a.setAttribute('href',nb.href);a.removeAttribute('data-p');a.removeAttribute('data-h');
      if(nb.target)a.setAttribute('target',nb.target);STATS.buttons++;
    });
    /* images: shared by EN and ES; replaced only if the photo is not the original upload (pixel size differs).
       The builder elements are read in visual order, which can differ from the design order (e.g. the dish photos on
       Where it works), so each builder photo is matched to its slot by identity: its alt text, then its pixel size
       (when that size belongs to exactly one slot). Only photos that match no slot keep the old positional pairing. */
    (function(){
      var slots=[];
      find(S.en.concat(S.es),'img[data-sbi^="'+g+':"]').forEach(function(t){
        var j=+t.getAttribute('data-sbi').split(':')[1];
        (slots[j]=slots[j]||{j:j,ts:[]}).ts.push(t);
      });
      slots=slots.filter(Boolean);
      if(!slots.length)return;
      slots.forEach(function(s){var t=s.ts[0];s.w=+t.getAttribute('data-sbw')||0;s.h=+t.getAttribute('data-sbh')||0;s.alt=N(t.getAttribute('alt'))});
      var nat=G.images.map(function(ni,j){return {ni:ni,j:j,slot:null,done:false}}).filter(function(n){return n.ni.src});
      if(!nat.length)return;
      function dims(n,s){return n.done&&s.w&&Math.abs(n.w-s.w)<=2&&Math.abs(n.h-s.h)<=2}
      function assign(){
        var free=slots.slice();
        function take(n,s){n.slot=s;free.splice(free.indexOf(s),1)}
        nat.forEach(function(n){var a=N(n.ni.alt);if(!a)return;var c=free.filter(function(s){return s.alt&&s.alt===a});if(c.length===1)take(n,c[0])});
        nat.forEach(function(n){if(n.slot||!n.done)return;var c=free.filter(function(s){return dims(n,s)});if(c.length===1&&slots.filter(function(s){return dims(n,s)}).length===1)take(n,c[0])});
        /* positional fallback only among the slots that existed before (indices below the number of builder photos in the group):
           slots added later (e.g. the 12 extra dish cards on Where it works, indices 8-19) have no builder photo, so a builder
           photo that matched nothing must never be dropped onto them */
        nat.forEach(function(n){if(n.slot)return;var pool=free.filter(function(s){return s.j<nat.length});var c=pool.filter(function(s){return s.j===n.j})[0]||pool[0];if(c)take(n,c)});
        nat.forEach(function(n){
          if(!n.slot||!n.done)return;
          var ts=n.slot.ts;
          if(!dims(n,n.slot)){
            ts.forEach(function(t){swapImg(t,n.ni.src)});STATS.images++;
            /* alt only follows a replaced photo; the design keeps its own alt (ES alts are in Spanish) */
            if(n.ni.alt)ts.forEach(function(t){if(!t.hasAttribute('aria-hidden')&&t.getAttribute('alt')!==n.ni.alt)t.setAttribute('alt',n.ni.alt)});
          }
        });
      }
      var left=nat.length;
      nat.forEach(function(n){
        pend++;var im=new Image();
        im.onload=function(){n.done=true;n.w=im.naturalWidth;n.h=im.naturalHeight;if(--left===0)assign();fin()};
        im.onerror=function(){if(--left===0)assign();fin()};
        im.src=n.ni.src;
      });
    })();
  });
  fin();
}
/* ---------------- render ----------------
   The builder serves its pages with an XHTML-Transitional doctype (= "almost standards" mode), which changes line-box heights
   (inline-flex/inline-block lines lose their strut: e.g. the hero eyebrow sits 13 px higher). To be pixel-faithful the loader
   reads the native content first and then REWRITES the document as a clean standards-mode HTML5 page (document.open/write):
   the builder viewer, its CSS resets and its AJAX navigation are gone from new pages; old pages never reach this code. */
function esc(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function autosizeSrc(){return '(function(){var last=0,W=window,D=document;function send(){var h=Math.ceil(D.documentElement.scrollHeight);if(h===last)return;last=h;'+
  'try{if(W.AppsApi&&AppsApi.setAppSize)AppsApi.setAppSize({width:D.documentElement.clientWidth,height:h})}catch(e){}'+
  'try{W.parent.postMessage(JSON.stringify({chlFrameHeight:h}),"*")}catch(e){}}send();setInterval(send,500);W.addEventListener("load",send)})();'}
function render(P,nat){
  if(W.__chlSbRendered)return;W.__chlSbRendered=1;
  var doc=D.implementation.createHTMLDocument('');
  var box=doc.createElement('div');box.innerHTML=P.html;var root=box.firstElementChild;
  bind(root,nat,function(){
    log('bound',JSON.stringify(STATS));
    var title=D.title||'Chololoy',md=D.querySelector('meta[name=description]'),desc=md?md.getAttribute('content'):'';
    var site=BASE.replace(/sb\/?$/,'');
    var html='<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">'+
      '<title>'+esc(title)+'</title>'+(desc?'<meta name="description" content="'+esc(desc)+'">':'')+
      '<link rel="icon" type="image/png" sizes="48x48" href="'+site+'assets/favicon-48.png?v=1"><link rel="icon" type="image/png" sizes="32x32" href="'+site+'assets/favicon-32.png?v=1"><link rel="shortcut icon" href="'+site+'favicon.ico?v=1"><link rel="apple-touch-icon" href="'+site+'apple-touch-icon.png?v=1"><script>'+FAVICON_JS+'</'+'script>'+
      (IFRAME?'<base target="_top">':'')+
      '<style id="chl-css">'+P.css+'</style>'+
      '<script>window.__CHL_SB='+JSON.stringify(CFG).replace(/</g,'\\u003c')+';window.__chlSbStats='+JSON.stringify(STATS)+';</'+'script></head>'+
      '<body>'+root.outerHTML+
      '<script src="'+BASE+'runtime.js?v='+V+'"></'+'script>'+
      '<script>window.__chlSbStats.ok=1;'+(IFRAME?autosizeSrc():'')+'</'+'script></body></html>';
    /* stop the builder viewer's pending timers so nothing touches the new document */
    var id=setTimeout(function(){},0);while(id>0){clearTimeout(id);clearInterval(id);id--}
    try{W.stop&&W.stop()}catch(e){}
    D.open();D.write(html);D.close();
  });
}
function start(){
  if(!D.body){return D.addEventListener('DOMContentLoaded',start)}
  setViewport();
  setFavicon();
  H.classList.add('chl-pre');
  var P=null,nat=null;
  function go(){if(P&&nat)render(P,nat)}
  function loadPage(k){script(BASE+k+'.js?v='+V,function(){P=W.__CHL_SB_PAGE;if(!P||P.key!==k)return bail('bad bundle');go()})}
  if(key)loadPage(key);
  waitNatives(function(n){
    nat=n;STATS.natives=n.count;log('natives',n.count,'raw',n.raw,'page',n.page,Object.keys(n.groups).join(','));
    if(!key){if(!n.page)return bail('no page key');key=n.page;loadPage(key)}
    else if(n.page&&n.page!==key){log('anchor page',n.page,'!= url page',key,'-> ignoring natives');nat={groups:{},count:0}}
    go();
  });
}
start();
})();
