from PIL import Image, ImageDraw, ImageFilter
S=4096  # 4x supersample of 1024
# Açık tema: gök mavisi → açık pembe zemin, beyaz ray, açık lila tahta
TOP=(143,216,255); BOT=(255,214,232); RAIL=(255,255,255); EDGE=(214,198,240); BOARD=(244,238,255)
COLORS=[(255,90,95),(255,159,28),(255,210,63),(59,206,122),(46,196,182),(58,134,255),(155,93,229),(241,91,181)]
def base(transparent=False, scale=1.0):
    img=Image.new('RGBA',(S,S),(0,0,0,0))
    if not transparent:
        grad=Image.new('RGBA',(1,256))
        for y in range(256):
            t=y/255; grad.putpixel((0,y),tuple(int(a+(b-a)*t) for a,b in zip(TOP,BOT))+(255,))
        img=grad.resize((S,S))
        glow=Image.new('RGBA',(S,S),(0,0,0,0)); g=ImageDraw.Draw(glow)
        g.ellipse([S*0.15,S*0.1,S*0.85,S*0.8],fill=(255,255,255,110))
        glow=glow.filter(ImageFilter.GaussianBlur(S*0.08)); img.alpha_composite(glow)
    # ray gölgesi
    sh=Image.new('RGBA',(S,S),(0,0,0,0)); sd=ImageDraw.Draw(sh)
    c0=S/2; R0=S*0.37*scale
    sd.rounded_rectangle([c0-R0,c0-R0+S*0.03*scale,c0+R0,c0+R0+S*0.03*scale],radius=R0*0.32,fill=(150,120,200,90))
    sh=sh.filter(ImageFilter.GaussianBlur(S*0.012)); img.alpha_composite(sh)
    d=ImageDraw.Draw(img)
    c=S/2; R=S*0.37*scale; T=S*0.085*scale
    # ray
    d.rounded_rectangle([c-R,c-R,c+R,c+R],radius=R*0.32,fill=RAIL,outline=EDGE,width=int(S*0.012*scale))
    bi=R-T
    d.rounded_rectangle([c-bi,c-bi,c+bi,c+bi],radius=bi*0.14,fill=BOARD)
    # mozaik 4x4
    grid=[[None,0,0,None],[2,5,5,7],[2,5,5,7],[None,3,3,None]]
    n=4; cell=(2*bi*0.86)/n; ox=c-cell*n/2; oy=c-cell*n/2; gap=cell*0.1
    for y in range(n):
        for x in range(n):
            k=grid[y][x]
            if k is None: continue
            x0=ox+x*cell+gap/2; y0=oy+y*cell+gap/2; x1=x0+cell-gap; y1=y0+cell-gap
            d.rounded_rectangle([x0,y0,x1,y1],radius=cell*0.2,fill=COLORS[k])
            ov=Image.new('RGBA',(S,S),(0,0,0,0)); od=ImageDraw.Draw(ov)
            od.rounded_rectangle([x0,y0,x1,y0+(y1-y0)*0.34],radius=cell*0.2,fill=(255,255,255,55))
            img.alpha_composite(ov); d=ImageDraw.Draw(img)
    # ray durakları
    for i in range(9):
        t=i/8; px=c-R+T/2+(2*R-T)*t
        d.ellipse([px-S*0.008,c+R-T/2-S*0.008,px+S*0.008,c+R-T/2+S*0.008],fill=(255,122,160,200))
    # flox + iz (alt kenarda, sağa doğru gidiyor)
    fy=c+R-T/2; fr=T*0.78
    ov=Image.new('RGBA',(S,S),(0,0,0,0)); od=ImageDraw.Draw(ov)
    for k,(off,a) in enumerate([(0.62,60),(0.44,100),(0.27,150)]):
        rr=fr*(0.45+0.12*k); fx=c+R*0.18-R*off
        od.ellipse([fx-rr,fy-rr,fx+rr,fy+rr],fill=(255,176,32,a))
    img.alpha_composite(ov); d=ImageDraw.Draw(img)
    fx=c+R*0.18
    d.ellipse([fx-fr,fy-fr,fx+fr,fy+fr],fill=(255,176,32),outline=(255,255,255),width=int(S*0.01*scale))
    ov=Image.new('RGBA',(S,S),(0,0,0,0)); od=ImageDraw.Draw(ov)
    od.ellipse([fx-fr*0.55,fy-fr*0.6,fx-fr*0.12,fy-fr*0.17],fill=(255,255,255,170))
    img.alpha_composite(ov)
    return img
def save(img,size,path,rgb=True):
    out=img.resize((size,size),Image.LANCZOS)
    if rgb: out=out.convert('RGB')
    out.save(path)
icon=base()
save(icon,1024,'assets/icon.png')
save(icon,48,'assets/favicon.png')
# Android adaptif ön plan: şeffaf, güvenli alana sığsın diye küçük
save(base(transparent=True,scale=0.72),1024,'assets/android-icon-foreground.png',rgb=False)
# Açılış: şeffaf logo
save(base(transparent=True,scale=0.95),1024,'assets/splash-icon.png',rgb=False)
print('ok')
