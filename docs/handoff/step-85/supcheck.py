import re,subprocess,sys,html
files=subprocess.check_output(['git','diff','--name-only'],text=True).split()
def art(t):
    m=re.search(r'<article.*?</article>',t,re.S); return m.group(0) if m else t
def text(t):
    t=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S)
    return len(re.sub(r'\s+',' ',html.unescape(re.sub(r'<[^>]+>',' ',t))).split())
for f in files:
    old=subprocess.check_output(['git','show','HEAD:'+f],text=True); new=open(f).read()
    so=re.findall(r'<sup>.*?</sup>',art(old)); sn=re.findall(r'<sup>.*?</sup>',art(new))
    po=re.findall(r'<pre.*?</pre>',old,re.S); pn=re.findall(r'<pre.*?</pre>',new,re.S)
    flag=[]
    if so!=sn: flag.append(f'sup {len(so)}->{len(sn)}')
    if po!=pn: flag.append('pre changed')
    wo,wn=text(art(old)),text(art(new))
    if wn<wo: flag.append(f'shorter {wo}->{wn}')
    print(f, wo,'->',wn, '; '.join(flag))
