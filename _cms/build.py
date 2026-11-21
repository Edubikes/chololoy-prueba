"""Arma las páginas CMS desde _cms/templates + _cms/content (lo que editan en Pages CMS)."""
import json,re,html as H,os
os.chdir(os.path.dirname(os.path.abspath(__file__))+'/..')

MEDIA = ('assets/','cdn/','videos/')

def rebase_path(s, prefix):
    if not s or s.startswith(('http://','https://','mailto:','tel:','#','data:','{{')):
        return s
    raw=s
    while raw.startswith('../'):
        raw=raw[3:]
    if raw.startswith('/'):
        raw=raw.lstrip('/')
    if raw.startswith(MEDIA):
        return prefix+raw
    return s

def rebase_srcset(val, prefix):
    parts=[]
    for chunk in val.split(','):
        chunk=chunk.strip()
        if not chunk: continue
        sp=chunk.split()
        sp[0]=rebase_path(sp[0], prefix)
        parts.append(' '.join(sp))
    return ', '.join(parts)

JOBS = (
    ('en','home-en.html','index.html',''),
    ('es','home-es.html','es/index.html','../'),
    ('en','where-it-works-en.html','pages/where-it-works/index.html','../../'),
    ('es','where-it-works-es.html','es/pages/where-it-works/index.html','../../../'),
    ('en','our-story-en.html','pages/our-story/index.html','../../'),
    ('es','our-story-es.html','es/pages/our-story/index.html','../../../'),
)

for lang, tpl_name, out, prefix in JOBS:
    tpl=open(f'_cms/templates/{tpl_name}').read()
    meta=json.load(open(f'_cms/templates/home-{lang}.meta.json'))
    vals={k:v for sec in json.load(open(f'_cms/content/home-{lang}.json')).values() for k,v in sec.items()}
    def raw(k):
        m=meta[k]; v=vals.get(k) or ''
        if v=='' or v==H.unescape(m['default']):
            return m['default'], True
        return v, False
    def val(k):
        if k not in meta:
            return ''
        v, is_def = raw(k)
        m=meta[k]
        typ=m.get('type','')
        is_media = typ in ('img','video') or '__img' in k or '__video' in k
        if is_media:
            if (not is_def) and typ=='img' and v.startswith(('assets/uploads','/assets/uploads')):
                v=v.lstrip('/')
            v=rebase_path(v, prefix)
            return H.escape(v, quote=True)
        if is_def:
            return v
        return H.escape(v, quote=True)
    def ss(mm):
        k=mm.group(1)
        if k not in meta: return ''
        v, is_def = raw(k)
        if is_def and meta[k].get('srcset'):
            return ' srcset="%s"'%H.escape(rebase_srcset(meta[k]['srcset'], prefix), quote=True)
        return ''
    tpl=re.sub(r'\{\{srcset:([a-z0-9_]+)\}\}',ss,tpl)
    open(out,'w').write(re.sub(r'\{\{([a-z0-9_]+)\}\}',lambda mm:val(mm.group(1)),tpl))
    print('ok',out)
