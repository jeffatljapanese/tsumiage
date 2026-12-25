# pack.py MODEL.bin OUT.txt SCALE: weights as one byte each
import sys,json,base64,numpy as np
w=np.fromfile(sys.argv[1],dtype=np.float32);q=float(sys.argv[3]) if len(sys.argv)>3 else 24
i=np.clip(np.round(w*q),-127,127).astype(np.int8);print('clipped',(abs(w*q)>127.5).sum())
open(sys.argv[2],'w').write(' '.join(json.load(open('top.json')))+'\n'+base64.b64encode(i.tobytes()).decode()+'\n')
