import zipfile,glob,os,sys
main=set()
for z in glob.glob('/home/user/bg/top-rope/assets/bundles/anim26/*.zip'):
    for n in zipfile.ZipFile(z).namelist():
        if n.endswith('.json'): main.add(os.path.basename(n)[:-5].upper())
print('stems on main',len(main))
for src in sys.argv[1:]:
    dst='/home/user/bg/top-rope/assets/bundles/anim26/'+os.path.basename(src)
    zi=zipfile.ZipFile(src); keep=[n for n in zi.namelist() if os.path.basename(n)[:-5].upper() not in main]
    with zipfile.ZipFile(dst,'w',zipfile.ZIP_DEFLATED) as zo:
        for n in keep: zo.writestr(n,zi.read(n))
    print(os.path.basename(src),len(zi.namelist()),'->',len(keep),round(os.path.getsize(dst)/1e6,1),'MB')
