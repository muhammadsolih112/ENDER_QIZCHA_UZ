from PIL import Image
from pathlib import Path
import base64,io

skin=Image.open(Path(__file__).with_name('skin.png')).convert('RGBA')
arm_width=3 if not skin.crop((54,20,56,32)).getchannel('A').getbbox() else 4
regions={
 'head':((0,0),(32,0),8,8),
 'torso':((16,16),(16,32),8,4),
 'armWave':((40,16),(40,32),arm_width,4),
 'armRest':((32,48),(48,48),arm_width,4),
 'legL':((0,16),(0,32),4,4),
 'legR':((16,48),(0,48),4,4),
}

def texture(part,face,w,h):
 base,outer,width,depth=regions[part]
 dx,dy={'top':(depth,0),'bottom':(depth+width,0),'left':(0,depth),'front':(depth,depth),'right':(depth+width,depth),'back':(2*depth+width,depth)}[face]
 def crop(origin):
  x,y=origin[0]+dx,origin[1]+dy
  return skin.crop((x,y,x+round(w/7),y+round(h/7)))
 image=Image.alpha_composite(crop(base),crop(outer))
 buf=io.BytesIO()
 image.save(buf,'PNG')
 return base64.b64encode(buf.getvalue()).decode()

def part(name,x,y,w,h,d):
 faces=''
 for f,fw,fh,transform in [('front',w,h,f'translateZ({d/2}px)'),('back',w,h,f'rotateY(180deg) translateZ({d/2}px)'),('left',d,h,f'rotateY(-90deg) translateZ({w/2}px)'),('right',d,h,f'rotateY(90deg) translateZ({w/2}px)'),('top',w,d,f'rotateX(90deg) translateZ({h/2}px)'),('bottom',w,d,f'rotateX(-90deg) translateZ({h/2}px)')]:
  faces+=f'<i style="width:{fw}px;height:{fh}px;left:{(w-fw)/2}px;top:{(h-fh)/2}px;transform:{transform};background-image:url(data:image/png;base64,{texture(name,f,fw,fh)})"></i>'
 return f'<span class="part {name}" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px">{faces}</span>'
model=''.join(part(*p) for p in [('head',28,0,56,56,56),('torso',28,56,56,84,28),('armWave',28-arm_width*7,56,arm_width*7,84,28),('armRest',84,56,arm_width*7,84,28),('legL',28,140,28,84,28),('legR',56,140,28,84,28)])
studio='<dialog class="studio" aria-label="Ender Qizchaning 3D skini"><button class="studio-close" aria-label="Yopish">×</button><div class="stage" data-arm="'+str(arm_width)+'"><div class="figure" aria-hidden="true">'+model+'</div></div></dialog>'
profile='<button class="portrait" aria-label="Ender Qizchaning 3D profilini ochish"><img src="/avatar.jpg" alt="">'
def enhance(html):
 return html.replace('https://www.thebestteam.uz/','https://discord.gg/B4z5tBdns').replace('<a class="brand" href="/"><img src="/avatar.jpg" alt=""> ENDER QIZCHA</a>',profile+'</button><a class="wordmark" href="/">ENDER QIZCHA</a>').replace('<img src="/avatar.jpg" alt="Ender Qizchaning YouTube profil rasmi">',profile+'<small>3D profil</small></button>').replace('<dialog class="player"',studio+'<dialog class="player"').replace('Yopish ×','Yopish')
