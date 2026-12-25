import sys; from PIL import Image
out,cols,w=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); I=[Image.open(f).convert('RGB') for f in sys.argv[4:]]; h=max(round(w*i.height/i.width) for i in I); rows=-(-len(I)//cols); S=Image.new('RGB',(cols*w+(cols-1)*6,rows*h+(rows-1)*6),(60,60,60))
for k,i in enumerate(I): S.paste(i.resize((w,round(w*i.height/i.width)),Image.LANCZOS),((k%cols)*(w+6),(k//cols)*(h+6)))
S.save(out,quality=88)
