/* EN / ES language switch for the frozen /aprobada/ preview.
   Remembers the choice; a flag click always wins.
   Never send the visitor to chololoy.com or to the newer site outside this folder. */
(function(){
  var K='chololoy-lang',d=document;
  var cur=/^es/i.test(d.documentElement.lang)?'es':'en';
  var PROD=/^(www\.)?chololoy\.com$/i;
  function get(){try{return localStorage.getItem(K)}catch(e){return null}}
  function set(v){try{localStorage.setItem(K,v)}catch(e){}}
  function snapBase(){
    var path=location.pathname||'/';
    var m=path.match(/^(.*\/aprobada)(?:\/|$)/);
    return m?m[1]:'';
  }
  function stay(raw){
    var base=snapBase();
    var u=new URL(raw,location.href);
    if(!base) return u.href;
    if(PROD.test(u.hostname)){
      var p=u.pathname||'/';
      if(p.charAt(0)!=='/') p='/'+p;
      return location.origin+base+(p==='/'?'/':p)+u.search+u.hash;
    }
    if(u.origin!==location.origin) return u.href;
    var path=u.pathname||'/';
    if(path===base||path.indexOf(base+'/')===0) return u.href;
    var project=base.slice(0, base.length-('/aprobada'.length));
    var rel=path;
    if(project&&(path===project||path===project+'/'||path.indexOf(project+'/')===0)){
      rel=path.slice(project.length)||'/';
    }
    if(rel.charAt(0)!=='/') rel='/'+rel;
    return location.origin+base+(rel==='/'?'/':rel)+u.search+u.hash;
  }
  function rewrite(){
    d.querySelectorAll('a[href]').forEach(function(a){
      var raw=a.getAttribute('href');
      if(!raw||raw.charAt(0)==='#'||/^(mailto:|tel:|javascript:)/i.test(raw)) return;
      try{
        var next=stay(raw);
        var abs=new URL(raw,location.href).href;
        if(next!==abs) a.setAttribute('href',next);
      }catch(e){}
    });
  }
  if(d.readyState==='loading') d.addEventListener('DOMContentLoaded',rewrite);
  else rewrite();
  d.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('.lang-sw a[data-lang]');
    if(!a) return;
    set(a.getAttribute('data-lang'));
    var raw=a.getAttribute('href')||'';
    try{
      var next=stay(raw);
      if(next!==new URL(raw,location.href).href){
        e.preventDefault();
        location.href=next;
      }
    }catch(err){}
  },true);
  var s=get();
  if((s==='es'||s==='en')&&s!==cur){
    var m=d.querySelector('meta[name="lang-alt"]');
    var raw=m&&m.getAttribute('content');
    if(raw){
      try{
        var dest=stay(raw);
        if(dest.indexOf('?')===-1) dest+=location.search;
        if(dest.indexOf('#')===-1) dest+=location.hash;
        location.replace(dest);
      }catch(e){}
    }
  }
})();
