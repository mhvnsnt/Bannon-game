import sys,struct
b=open(sys.argv[1],'rb').read(); off=int(sys.argv[2]); n=int(sys.argv[3])
c=b[off:off+n]; w=struct.unpack_from('<%dI'%(n//4),c)
p=[0]+[w[i]^w[i-1] for i in range(1,len(w))]
out=struct.pack('<%dI'%len(p),*p)
print(out[:64].hex(' '))
