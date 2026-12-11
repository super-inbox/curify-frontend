"""Generate Curify's original schematic sketch worksheets. No third-party artwork."""
from pathlib import Path
from html import escape
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import A4, letter

OUT = Path(__file__).resolve().parents[1] / 'public/resources/fashion-sketches-v1'
W, H = 600, 840
INK = '#727780'
LIGHT = '#d9dce2'
FIGURE = [
 ('M',-13,59),('L',-14,78),('C',-27,81,-55,84,-68,97),
 ('C',-79,129,-85,188,-91,242),('L',-83,249),('C',-72,216,-61,173,-52,145),
 ('C',-48,175,-40,198,-38,214),('C',-49,236,-54,260,-48,284),
 ('C',-44,334,-34,387,-31,434),('L',-43,473),('C',-42,480,-24,482,-17,475),
 ('L',-8,366),('C',-5,338,-4,319,0,305),('C',4,319,5,338,8,366),
 ('L',17,475),('C',24,482,42,480,43,473),('L',31,434),
 ('C',34,387,44,334,48,284),('C',54,260,49,236,38,214),
 ('C',40,198,48,175,52,145),('C',61,173,72,216,83,249),('L',91,242),
 ('C',85,188,79,129,68,97),('C',55,84,27,81,14,78),('L',13,59)
]

def worksheet(kind):
 a=[]
 def text(x,y,s,size=11,color='#30343b'):a.append(('text',x,y,s,size,color))
 def line(x,y,x2,y2,color=LIGHT,width=.7):a.append(('line',x,y,x2,y2,color,width))
 def figure(x,y,scale,view):
  a.append(('ellipse',x-22*scale,y+2*scale,44*scale,60*scale,INK,.9))
  p=[]
  for cmd,*v in FIGURE:p.append((cmd,*[z*scale+(x if i%2==0 else y) for i,z in enumerate(v)]))
  a.append(('path',p,INK,.9))
  # A faint vertical guide is a visual alignment aid, not a measurement scale.
  line(x,y+80*scale,x,y+458*scale,'#e5e7eb',.5)
  if view=='back':
   a.append(('path',[('M',x-14*scale,y+79*scale),('C',x-5*scale,y+88*scale,x+5*scale,y+88*scale,x+14*scale,y+79*scale)],INK,.65))
  else:
   a.append(('path',[('M',x-14*scale,y+79*scale),('C',x-7*scale,y+96*scale,x+7*scale,y+96*scale,x+14*scale,y+79*scale)],INK,.65))
  text(x-15,y-12,view.upper(),9,'#727780')
 titles={'single':'Single-figure sketch worksheet','front-back':'Front and back sketch worksheet','six-ideas':'Six-look fashion idea worksheet'}
 text(40,42,'CURIFY / OPEN DESIGN RESOURCES',9,'#727780')
 text(40,76,titles[kind],21)
 text(40,100,'Draw garment shapes over the light outlines. Keep construction notes separate.',10)
 text(40,130,'PROJECT:',9);line(91,133,336,133)
 text(363,130,'DATE:',9);line(397,133,558,133)
 if kind=='single':
  figure(220,192,1.03,'front')
  text(387,195,'DESIGN NOTES',10)
  for i,label in enumerate(['Silhouette','Fabric / texture','Color / detail','Questions to test']):
   text(387,226+i*95,label,9,'#727780')
   for j in range(3):line(387,244+i*95+j*17,557,244+i*95+j*17)
 elif kind=='front-back':
  figure(172,196,.95,'front');figure(429,196,.95,'back')
  text(40,700,'Keep neckline, hem and seam intent consistent between views.',10)
  for y in [724,748]:line(40,y,558,y)
 else:
  for row in range(2):
   for col in range(3):
    x=120+180*col;y=193+278*row
    text(x-61,y-30,f'LOOK {row*3+col+1}',9)
    figure(x,y,.43,'front')
    line(x-63,y+227,x+63,y+227)
 text(40,790,'Original schematic outlines for concept sketching; not a pattern or fit reference.',9,'#727780')
 text(40,808,'Curify v1.0 / 2026-12-11 / Reuse and print for personal or commercial design work.',8,'#727780')
 text(40,822,'curify-ai.com/resources/fashion-sketch-templates',8,'#727780')
 return a

def svg(actions,title):
 out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="210mm" height="294mm" viewBox="0 0 {W} {H}" role="img" aria-labelledby="title desc"><title id="title">{escape(title)}</title><desc id="desc">Original light-grey schematic fashion figure worksheet with space for drawing and notes.</desc><rect width="600" height="840" fill="white"/>']
 for kind,*v in actions:
  if kind=='text':
   x,y,s,size,color=v;out.append(f'<text x="{x}" y="{y}" font-size="{size}" font-family="Arial, sans-serif" fill="{color}">{escape(s)}</text>')
  elif kind=='line':
   x,y,x2,y2,c,w=v;out.append(f'<path d="M{x} {y} L{x2} {y2}" fill="none" stroke="{c}" stroke-width="{w}"/>')
  elif kind=='ellipse':
   x,y,w,h,c,sw=v;out.append(f'<ellipse cx="{x+w/2}" cy="{y+h/2}" rx="{w/2}" ry="{h/2}" fill="none" stroke="{c}" stroke-width="{sw}"/>')
  else:
   commands,c,w=v;d=' '.join(cmd+' '+' '.join(f'{n:.3f}' for n in points) for cmd,*points in commands);out.append(f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round"/>')
 return ''.join(out)+'</svg>\n'

def pdf(actions,path,size,title):
 c=canvas.Canvas(str(path),pagesize=size,pageCompression=1,invariant=1)
 c.setTitle(title);c.setAuthor('Curify');c.setSubject('Original printable fashion concept worksheet, version 1.0')
 pw,ph=size;scale=min(pw/W,ph/H);c.translate((pw-W*scale)/2,(ph-H*scale)/2);c.scale(scale,scale)
 for kind,*v in actions:
  if kind=='text':
   x,y,s,n,color=v;c.setFillColor(color);c.setFont('Helvetica',n);c.drawString(x,H-y,s)
  elif kind=='line':
   x,y,x2,y2,color,w=v;c.setStrokeColor(color);c.setLineWidth(w);c.line(x,H-y,x2,H-y2)
  elif kind=='ellipse':
   x,y,w,h,color,sw=v;c.setStrokeColor(color);c.setLineWidth(sw);c.ellipse(x,H-y-h,x+w,H-y,stroke=1,fill=0)
  else:
   points,color,w=v;p=c.beginPath()
   for cmd,*z in points:
    if cmd=='M':p.moveTo(z[0],H-z[1])
    elif cmd=='L':p.lineTo(z[0],H-z[1])
    else:p.curveTo(z[0],H-z[1],z[2],H-z[3],z[4],H-z[5])
   c.setStrokeColor(color);c.setLineWidth(w);c.drawPath(p,stroke=1,fill=0)
 c.showPage();c.save()

if __name__=='__main__':
 OUT.mkdir(parents=True,exist_ok=True)
 for kind in ['single','front-back','six-ideas']:
  a=worksheet(kind);title='Curify '+kind+' fashion sketch worksheet'
  (OUT/f'{kind}.svg').write_text(svg(a,title))
  for suffix,size in [('a4',A4),('letter',letter)]:pdf(a,OUT/f'{kind}-{suffix}.pdf',size,title)
 (OUT/'LICENSE.txt').write_text('Curify Fashion Sketch Worksheets v1.0 — December 11, 2026\n\nOriginal schematic artwork created for Curify. You may download, print, modify and use these worksheets and your resulting designs for personal, teaching or commercial work. Attribution is welcome, not required. Do not imply Curify endorses your designs or redistribute the unchanged files as an exclusive product.\n\nThese outlines are concept sketching aids, not body measurements, sewing patterns, manufacturing flats or fit validation. No warranty of anatomical, garment or production accuracy.\nSource and updates: https://www.curify-ai.com/resources/fashion-sketch-templates\n')
