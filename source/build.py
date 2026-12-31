import os,sys
os.makedirs('built',exist_ok=True)
D={'Four-dot spiral 2':'Copies of one shape chained into spirals','Mandala':'Draw with repeating symmetry','Photo spiral':'A picture tiled into spiral arms','Blooms':'Layered petals that grow where you press','Ink':'Glowing ink in thick liquid','Sand':'A round glass drum of colored sand','Kaleidoscope':'Sticks between three mirrors become polyhedra'}
r=lambda f:open('toys/'+f).read()
for n,d in D.items():
    h=300 if n=='Sand' else 282
    x=r('chain.js') if n.startswith('Four') else ''
    open(f'Toytoys/{n}.html','w').write(f'''<!DOCTYPE html>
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
''')
open('Toytoys/Golden strobe 2.html','w').write(open('toys/strobe.html').read())
