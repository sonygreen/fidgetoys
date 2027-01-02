import os,sys
os.makedirs('built',exist_ok=True)
D={'Four-dot spiral 2':'Copies of one shape chained into spirals','Mandala':'Draw with repeating symmetry','Photo spiral':'A picture tiled into spiral arms','Blooms':'Layered petals that grow where you press','Ink':'Glowing ink in thick liquid','Sand':'A round glass drum of colored sand','Kaleidoscope':'Sticks between three mirrors become polyhedra'}
NEW={'Tessellate':('Tiles that always fit together',0),'Infinity disc':('Tiles shrinking forever toward the rim of a circle',0),'Goo':('Soft blobs that merge and split',0),'Silk':('A hanging cloth to pull and drape',1),
'Morph':('Tiles that melt from squares into birds, fish and stars',0),'Endless zoom':('A picture that contains itself',0),'Which way is down':('Marbles on stairs in a room with no fixed floor',1),'Impossible blocks':('Cubes that only connect from one angle',0),
'Peel':('A ball made of one spiral ribbon',1),'Flock':('Birds that follow your finger',1),'Clay':('A soft lump to push and pull',1),'Attractor':('Glowing specks swirling around points',1)}
r=lambda f:open('toys/'+f).read()
def page(n,d,x,h):
    return f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{n}</title><meta name="fidget" content="{h}">
<style>
{r('kit.css')}</style></head><body><main><canvas id="c" role="img" aria-label="{d}"></canvas><div id="hint"></div></main><footer></footer>
<script>
{{
{r('look.js')}
{r('fx.js')}
{r('kit.js')}
{x}
// ---- {n} ----
{r(n+'.js')}}}
</script></body></html>
'''
for n,d in D.items():open(f'Toytoys/{n}.html','w').write(page(n,d,r('chain.js') if n.startswith('Four') else '',300 if n=='Sand' else 282))
for n,(d,ms) in NEW.items():
    if os.path.exists(f'toys/{n}.js'):gfx=n not in('Morph','Impossible blocks');open(f'Toytoys/{n}.html','w').write((lambda h:h.replace('\nK.start();','\neasy(K);K.start();') if gfx else h)(page(n,d,(f'const MS={"true" if ms else "false"};\n'+r('gfx.js')) if n not in('Morph','Impossible blocks') else "const css=c=>`rgb(${c.map(v=>Math.round(lim(v,0,1)*255))})`,mixc=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);" ,300)))
open('Toytoys/Golden strobe 2.html','w').write(r('strobe.html'))
