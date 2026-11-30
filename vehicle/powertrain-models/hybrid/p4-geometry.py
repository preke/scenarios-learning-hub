"""Editable original geometry of the IHERD P4 classroom concept.
Copyright (c) 2026 MotorLab contributors. SPDX-License-Identifier: MIT.
Requires Python 3, NumPy and OpenCV-Python. No downloaded geometry is embedded in this script.
All dimensions and interface centers in the functions below are in meters; X rearward / Y up / Z left.
Running this file writes a portable NPZ of named arrays and a JSON part index to the requested folder.
The public-domain Yaris donor, its stamped-floor pass-through and the modified wheel carriers live in the GLB.
"""
import numpy as np
from math import pi,cos,sin
P=[]
def store(name,g,color,v,t,interface=''):
 v=np.asarray(v,float);t=np.asarray(t,np.int32)
 P.append(dict(name=name,key=g,color=color,p=v,t=t,interface=interface))
def lathe(name,g,c,a,b,stations,n=48,interface=''):
 a,b=np.asarray(a),np.asarray(b);axis=b-a;unit=axis/np.linalg.norm(axis);ref=[0,0,1] if abs(unit[2])<.85 else [1,0,0];u=np.cross(unit,ref);u/=np.linalg.norm(u);v=np.cross(unit,u);ang=np.arange(n)*2*pi/n;circle=np.cos(ang)[:,None]*u+np.sin(ang)[:,None]*v
 vert=np.vstack([a+q*axis+r*circle for q,r in stations]);faces=[]
 for j in range(len(stations)-1):
  for i in range(n):
   a0=j*n+i;b0=j*n+(i+1)%n
   faces.extend([[a0,b0,b0+n],[a0,b0+n,a0+n]])
 base=len(vert);vert=np.vstack((vert,a+stations[0][0]*axis,a+stations[-1][0]*axis))
 for i in range(n):
  j=(i+1)%n;k=(len(stations)-1)*n;faces+= [[base,j,i],[base+1,k+i,k+j]]
 store(name,g,c,vert,faces,interface)
def tube(name,g,c,a,b,r,interface=''):
 lathe(name,g,c,a,b,[(0,r*.94),(.05,r),(.95,r),(1,r*.94)],24,interface)
def contour_rect(x,z,w,l,curve,n=7):
 q=[]
 for cx,cz,ang in [(w/2-curve,l/2-curve,0),(-w/2+curve,l/2-curve,pi/2),(-w/2+curve,-l/2+curve,pi),(w/2-curve,-l/2+curve,pi*1.5)]:
  for a in np.linspace(ang,ang+pi/2,n):q.append([x+cx+curve*cos(a),z+cz+curve*sin(a)])
 return np.array(q)
def slab(name,g,c,outline,height,axis='Y',interface=''):
 outline=np.array(outline);a,b=height;n=len(outline)
 def coords(z):return np.column_stack((outline[:,0],np.full(n,z),outline[:,1])) if axis=='Y' else np.column_stack((outline,np.full(n,z)))
 v=np.vstack((coords(a),coords(b)));t=[]
 for i in range(n):
  j=(i+1)%n;t.extend([[i,j,j+n],[i,j+n,i+n]])
 # Shapes convex. Use centers for robust triangular fans.
 v=np.vstack((v,v[:n].mean(0),v[n:].mean(0)))
 for i in range(n):
  j=(i+1)%n;t.extend([[2*n,j,i],[2*n+1,i+n,j+n]])
 if axis=='Y':t=np.array(t)[:,::-1]
 store(name,g,c,v,t,interface)
def box(name,g,c,x,z,w,l,y0,y1,bevel=.01,interface=''):
 slab(name,g,c,contour_rect(x,z,w,l,min(bevel,w*.4,l*.4)),(y0,y1),interface=interface)
def rect_bar(name,g,c,a,b,w,h,interface=''):
 a,b=np.array(a,float),np.array(b,float);vec=b-a;axis=vec/np.linalg.norm(vec);u=np.cross(axis,[0,1,0]);u/=np.linalg.norm(u);v=np.cross(axis,u)
 cs=np.array([w*u/2+h*v/2,-w*u/2+h*v/2,-w*u/2-h*v/2,w*u/2-h*v/2]);nv=np.vstack([a+cs,b+cs]);t=[[0,2,1],[0,3,2],[4,5,6],[4,6,7]]
 for i in range(4):
  j=(i+1)%4;t.extend([[i,j,j+4],[i,j+4,i+4]])
 store(name,g,c,nv,t,interface)
def wire(name,g,c,path,r,interface=''):
 # Watertight multiring cable, filleted in plan through local corner interpolation.
 path=np.array(path,float);po=[path[0]]
 for i in range(1,len(path)-1):
  p=path[i];a=(path[i-1]+p*4)/5;b=(path[i+1]+p*4)/5
  for t in np.linspace(0,1,6):po.append((1-t)**2*a+2*(1-t)*t*p+t*t*b)
 po.append(path[-1]);po=np.array(po)
 n=12;angles=np.arange(n)*2*pi/n;verts=[];t=[];axis0=np.array([1.,0,0])
 for i,v in enumerate(po):
  axis=po[min(i+1,len(po)-1)]-po[max(0,i-1)];axis/=np.linalg.norm(axis)
  if abs(axis@axis0)>.92:axis0=np.array([0.,0,1.]) if abs(axis[2])<.85 else np.array([0.,1.,0.])
  u=axis0-(axis@axis0)*axis;u/=np.linalg.norm(u);axis0=u;w=np.cross(axis,u)
  verts.extend(v+r*(np.cos(angles)[:,None]*u+np.sin(angles)[:,None]*w))
  if i:
   for k in range(n):
    j=(k+1)%n;a=(i-1)*n+k;b=(i-1)*n+j;t.extend([[a,b,b+n],[a,b+n,a+n]])
 end=n*(len(po)-1);verts.extend([po[0],po[-1]]);base=len(verts)-2
 for i in range(n):
  j=(i+1)%n;t.extend([[base,j,i],[base+1,end+i,end+j]])
 store(name,g,c,verts,t,interface)
def motorbox():
 g='edrive';c='#9b70a4';dark='#75577d';metal='#b5abb7'
 # Motor and differential have parallel transverse axes, with a shallow reduction case between them.
 x,y=1.335,.221
 a,b=(x,y,.058),(x,y,.318)
 st=[(0,.061),(.04,.069),(.10,.083),(.15,.083)]
 for i in range(6):
  u=.20+i*.095;st.extend([(u,.081),(u+.012,.086),(u+.035,.086),(u+.045,.081)])
 st.extend([(.81,.082),(.845,.077),(.89,.075),(.95,.064),(1,.046)])
 lathe('后电机 · 带散热筋的封闭机壳',g,c,a,b,st)
 # gearbox silhouette: ellipse hulls of offset motor & lower differential, meshed as convex outline.
 import cv2
 pts=[]
 for px,py,ra in [(x,y,.077),(1.179,.221,.057)]:
  pts += [[px+ra*cos(t),py+ra*sin(t)] for t in np.linspace(0,2*pi,40,endpoint=False)]
 outline=cv2.convexHull(np.array(pts,np.float32)).reshape(-1,2)
 slab('固定减速器与差速器 · 联合壳体',g,dark,outline,(-.086,.058),'Z')
 for side in [-1,1]:
  z0=-.086 if side==-1 else .058
  p0=np.array([1.179,.221,z0]);p1=p0+np.array([0,0,.039*side]);lathe(('右' if side==-1 else '左')+'输出轴承盖',g,metal,p0,p1,[(0,.041),(.22,.041),(.40,.034),(.71,.034),(.81,.029),(1,.029)],32)
 # Halfshafts end at the inboard face of the rear wheel carriers.
 for side,begin,end in [(-1,-.125,-.702),(1,.097,.702)]:
  label='右' if side==-1 else '左';a=np.array([1.179,.221,begin]);b=np.array([1.205,.302,end]);d=b-a
  lathe(label+'后半轴 · 等速节与防尘套',g,'#927596',a,b,[(0,.024),(.025,.028),(.06,.029),(.08,.031),(.10,.023),(.12,.029),(.14,.021),(.16,.025),(.18,.015),(.20,.013),(.75,.013),(.77,.017),(.79,.024),(.81,.019),(.83,.025),(.85,.023),(.88,.030),(.91,.029),(.94,.029),(1,.023)],32,'rear hub mating')
  tip=np.array([1.205,.302,end+side*.0125]);lathe(label+'后轮驱动法兰',g,metal,b,tip,[(0,.023),(.4,.035),(.9,.037),(1,.036)],32,'rear hub mating')
  splineEnd=np.array([1.205,.302,side*.749]);lathe(label+'后轮 · 花键驱动轴颈',g,metal,tip,splineEnd,[(0,.016),(.08,.018),(.87,.018),(1,.015)],32,'rear hub mating')
 for j in [0,1,2]:
  a=2*pi*(.08+j/3);cx=x+.053*cos(a);cy=y+.053*sin(a)
  tube('电机端盖六角紧固件 '+str(j+1),g,'#c4bbc8',(cx,cy,.301),(cx,cy,.311),.004)
 # Mount tabs span the motor casing to the forward crossmember, distinct from rolling components.
 for j,z in enumerate([-.052,.239]):
  rect_bar('电驱悬置支架 '+str(j+1),g,dark,(1.181 if j==0 else 1.300,.259 if j==0 else .281,z),(1.063,.395 if j==0 else .417,z),.035,.014,'original rear crossmember')
  tube('电驱悬置衬套 '+str(j+1),g,'#4f5559',(1.065,.395 if j==0 else .417,z-.025),(1.065,.395 if j==0 else .417,z+.025),.014,'original rear crossmember')
 # Elastomer contact pads bridge the measured clearance between the transverse bushes and the donor brackets.
 for j,(x,z,y0,y1) in enumerate([(1.069,-.032,.405,.410),(1.057,.215,.422,.432)]):
  box('电驱悬置弹性衬垫 '+str(j+1),g,'#50575a',x,z,.009,.007,y0,y1,.002,'original rear crossmember')
def battery_inverter():
 g='traction';x,z=1.60,0.0
 # Cargo area HEV pack, above the original spare-wheel well, leaving the donor tank and exhaust in place.
 # Crossbars and feet mount to the longitudinal edges of the cargo floor.
 for ix,bx in enumerate([1.412,1.785]):
  box('电池托架横梁 '+str(ix+1),g,'#455f61',bx,z,.043,.839,.492,.513,.006,'luggage floor support')
  for side in [-1,1]:
   box('托架脚 '+str(ix+1)+('左' if side>0 else '右'),g,'#5b7573',bx,side*.393,.064,.061,([[.4833,.4813],[.4863,.4854]][ix][side>0]),.492,.008,'luggage floor support')
 box('高压电池 · 托盘',g,'#528e80',x,z,.50,.665,.513,.539,.025)
 box('高压电池 · 封闭壳体',g,'#62aa96',x,z,.492,.653,.539,.640,.024)
 box('高压电池 · 密封上盖',g,'#74b19c',x,z,.505,.665,.640,.651,.025)
 for i in range(7):
  box('上盖压筋 '+str(i+1),g,'#65a991',1.407+.061*i,0,.016,.48,.650,.657,.007)
 for sx in [-1,1]:
  for sz in [-1,1]:
   a=(x+sx*.223,.651,sz*.301);b=(a[0],.658,a[2]);lathe('电池盖紧固件 '+str(sx)+' '+str(sz),g,'#afbfba',a,b,[(0,.007),(1,.007)],6)
 # Brackets support the inverter from the forward pack crossmember; fixed joints touch their parent.
 for j,bz in enumerate([.010,.136]):
  box('逆变器支承连接梁 '+str(j+1),'traction','#59746d',1.368,bz,.091,.022,.491,.503,.004,'luggage floor support')
 # Adjacent, non-overlapping controller, on its own bracket above the forward cargo floor.
 g='inverter';c='#c5a15c';x=1.256;z=.073
 box('逆变器安装座',g,'#8d815f',x,z,.165,.217,.497,.510,.012,'luggage floor support')
 box('逆变器冷板',g,'#aba487',x,z,.167,.209,.510,.520,.015)
 box('逆变器 · 封闭功率模块',g,c,x,z,.155,.198,.520,.595,.014)
 box('功率模块密封盖',g,'#d2b578',x,z,.160,.203,.595,.604,.015)
 for i in range(6):
  box('逆变器冷却筋 '+str(i+1),g,'#c4a15e',x-.056+.0225*i,z,.007,.155,.603,.617,.003)
 for side in [-1,1]:
  for k in [-1,1]:
   a=(x+side*.061,.604,z+k*.084);b=(a[0],.611,a[2]);lathe('控制器盖螺栓 '+str(side)+' '+str(k),g,'#ccbda4',a,b,[(0,.004),(1,.004)],6)
def cables():
 # The DC connectors face one another above the trunk floor. The three phase wires
 # descend through a single sealed aperture in the floor and terminate at the motor end connector.
 for j,z in enumerate([.035,.062]):
  wire('直流母线 '+('正极' if j==0 else '负极'),'wiring','#cd7b44',[(1.35,.571,z),(1.337,.571,z),(1.334,.568,z)],.005,'battery/inverter connector')
 # This route goes above the trunk floor only until the grommet, then down along the motor face.
 for j in range(3):
  dz=.010*j
  wire('三相动力线 '+('UVW'[j]),'wiring','#d28749',[(1.213+j*.010,.548,.172),(1.211+j*.009,.548,.202+dz),(1.200,.532,.230+dz),(1.199,.458,.230+dz),(1.199,.360,.230+dz),(1.275,.322,.230+dz),(1.325,.302,.230+dz)],.004,'sealed floor feedthrough + motor')
 box('电机接线座','edrive','#795883',1.323,.241,.038,.050,.285,.307,.005)
 box('DC 双极插座','traction','#414d51',1.348,.049,.013,.055,.557,.585,.003)
 box('DC 双极输入座','inverter','#5a5751',1.334,.049,.012,.053,.555,.582,.003)
 box('交流输出座','inverter','#605c52',1.223,.173,.048,.018,.532,.560,.003)
def gland():
 # Four closed strips connected at their ends surround the real opening in the source floor.
 # The stamped panel is sloped; per-corner heights follow the source surface rather than crossing the aperture.
 g='inverter';x=1.198;z=.240
 lo=np.array([[x-.015,z-.023],[x+.015,z-.023],[x+.015,z+.023],[x-.015,z+.023]])
 hi=np.array([[x-.021,z-.029],[x+.021,z-.029],[x+.021,z+.029],[x-.021,z+.029]])
 def floor_y(px,pz):
  return .4113 + (pz-.240)*.014 - max(0,px-1.205)*.47
 vert=[]
 for rim,shift in [(hi,.0035),(lo,.0035),(lo,-.0020),(hi,-.0020)]:
  vert.extend([[px,floor_y(px,pz)+shift,pz] for px,pz in rim])
 faces=[]
 for band in range(4):
  for i in range(4):
   a=4*band+i;b=4*band+(i+1)%4;c=4*((band+1)%4)+(i+1)%4;d=4*((band+1)%4)+i;faces.extend([[a,b,c],[a,c,d]])
 store('三相线束 · 地板密封护圈',g,'#545e60',vert,faces,'sealed floor feedthrough')
def create():
 P.clear();motorbox();battery_inverter();cables();gland();return P

if __name__=='__main__':
 import argparse,json
 from pathlib import Path
 parser=argparse.ArgumentParser(description='Export the P4 teaching concept parts in assembled metric coordinates.')
 parser.add_argument('output',help='destination directory for p4-new-parts.npz and p4-new-parts.json')
 dest=Path(parser.parse_args().output);dest.mkdir(parents=True,exist_ok=True)
 arrays={};index=[]
 for i,part in enumerate(create()):
  key='part'+str(i+1);arrays[key+'_vertices']=part['p'];arrays[key+'_triangles']=part['t']
  index.append({'key':key,'name':part['name'],'assembly':part['key'],'color':part['color'],'matingInterface':part['interface']})
 np.savez_compressed(dest/'p4-new-parts.npz',**arrays)
 (dest/'p4-new-parts.json').write_text(json.dumps({'units':'meter','axes':'X rearward, Y up, Z vehicle left','license':'MIT','parts':index},ensure_ascii=False,indent=2),encoding='utf-8')
