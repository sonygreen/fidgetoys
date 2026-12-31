import os,sys
os.makedirs('Toys3',exist_ok=True)
D={'Four-dot spiral 2':'Copies of one shape chained into spirals','Mandala':'Draw with repeating symmetry','Photo spiral':'A picture tiled into spiral arms','Blooms':'Layered petals that grow where you press','Kaleidoscope':'Sticks between three mirrors become polyhedra'}
r=lambda f:open('s3/'+f).read()
for n,d in D.items():
    h=242
    x=r('chain.js') if n.startswith('Four') else ''
    open(f'Toys3/{n}.html','w').write(f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{n}</title><meta name="fidget" content="{h}">
<style>
{r('kit.css')}</style></head><body><main><canvas id="c" role="img" aria-label="{d}"></canvas><div id="hint"></div></main><footer></footer>
<script>
{{
{r('look.js')}
{r('kit.js')}
{x}
// ---- {n} ----
{r(n+'.js')}}}
</script></body></html>
''')
open('Toys3/Golden strobe 2.html','w').write(open('s3/strobe.html').read())
