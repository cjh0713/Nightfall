import * as T from './three.js'
const $=s=>document.querySelector(s), PI=Math.PI, V=(...x)=>new T.Vector3(...x)
let seed=89891
const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),pick=a=>a[Math.floor(rnd()*a.length)]
const canvas=$('canvas'),gl=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance'})
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.035,135),world=new T.Group()
scene.add(world)
scene.background=new T.Color(0x091226)
const uni=v=>({value:v}), time=uni(0),wet=uni(1),flash=uni(0),res=uni(new T.Vector2())
function canvasTex(w,h,paint){
 const c=document.createElement('canvas');c.width=w;c.height=h;let g=c.getContext('2d');paint(g,w,h)
 const t=new T.CanvasTexture(c);t.anisotropy=Math.min(8,gl.capabilities.getMaxAnisotropy());return t
}
let atlasG,ax=4,ay=4,row=0
const atlas=canvasTex(4096,4096,g=>atlasG=g)
function tile(w,h,paint){
 if(ax+w+4>4096){ax=4;ay+=row+8;row=0}
 if(ay+h>4096)throw Error('atlas full')
 let g=atlasG;g.save();g.translate(ax,ay);g.beginPath();g.rect(0,0,w,h);g.clip();paint(g,w,h);g.restore()
 let t=[(ax+1)/4096,1-(ay+h-1)/4096,(w-2)/4096,(h-2)/4096];ax+=w+8;row=Math.max(row,h);return t
}
const cream='#fff2cc',red='#d52c1c',black='#151821',steel='#637082',metal='#b8c3ca',yellow='#ffb122',white='#fffdf4',teal='#087d82',navy='#253046'
function rect(g,c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
function print(g,str,x,y,size,color,max=1900,style='900',font='Arial'){
 g.fillStyle=color;g.font=style+' '+size+'px '+font;g.textAlign='center';g.textBaseline='middle';g.fillText(str,x,y,max)
}
function label(str,c=cream,bg=black,w=384,h=96,style='900'){return tile(w,h,(g,w,h)=>{rect(g,bg,0,0,w,h);print(g,str,w/2,h*.54,h*.8,c,w*.92,style)})}
function sun(g,x,y,r){
 g.save();g.translate(x,y);g.beginPath();g.arc(0,0,r,0,PI*2);g.clip()
 for(let i=0;i<8;i++)rect(g,['#ffba30','#ff9a1c','#ff801a','#ff6519','#fa4810','#ef3016','#d21a12','#b81010'][i],-r,-r+i*r/4,2*r,r*(i<3?.27:.19))
 g.restore()
}
function brand(fuel=false){return tile(fuel?896:1536,192,(g,w,h)=>{
 rect(g,cream,0,0,w,h);sun(g,113,96,82)
 print(g,fuel?'GAS':'NIGHTFALL',fuel?422:696,107,161,'#a61510',fuel?425:951,'italic 1000','Arial Black,Arial')
 rect(g,'#ba1e17',w-282,19,259,154);print(g,fuel?'24':'MART',w-153,104,126,cream,231,'italic 900')
})}
const storeLogo=brand(),fuelLogo=brand(true),openSign=tile(512,212,(g,w,h)=>{
 rect(g,'#190d1c',0,0,w,h);g.shadowBlur=23;g.shadowColor='#00eeff';g.strokeStyle='#55ecff';g.lineWidth=8;g.beginPath();g.roundRect(18,18,w-36,h-36,75);g.stroke();g.shadowColor='#ff1800';print(g,'OPEN',256,115,135,'#ff5434',418,'italic bold')
})
const prices=tile(448,500,(g,w,h)=>{
 rect(g,'#100f15',0,0,w,h)
 for(let i=0;i<3;i++){let y=i*166;rect(g,'#443f44',0,y,w,5);print(g,['REGULAR','PREMIUM','DIESEL'][i],92,y+84,38,i==2?'#31f995':cream,160);g.shadowColor='#f20';g.shadowBlur=10;print(g,['1.29⁹','1.49⁹','1.19⁹'][i],313,y+87,105,'#ff4423',242,'bold','monospace');g.shadowBlur=0}
})
const cCache={}
function rgb(c){return cCache[c]??=(c.match(/\w\w/g).map(k=>parseInt(k,16)/255))}
let bufs=[[],[],[],[],[]],idx=[]
let offset=[0,0,0,0],batches=[]
function local(x,y,z,a,fn){let prev=offset;offset=[x,y,z,a];fn();offset=prev}
const geomBox=new T.BoxGeometry(),cyls={},plane=new T.PlaneGeometry()
const v=V(),n=V(),mt=new T.Matrix4(),q=new T.Quaternion(),q2=new T.Quaternion()
function shape(geo,x,y,z,w,h,d,col,e=0,rot=0,tex=null){
 let [ox,oy,oz,a]=offset,ca=Math.cos(a),sa=Math.sin(a)
 q.setFromAxisAngle(V(0,1,0),a)
 if(typeof rot=='number')q.multiply(q2.setFromAxisAngle(V(0,1,0),rot));else if(rot.isQuaternion)q.multiply(rot);else q.multiply(q2.setFromEuler(new T.Euler(...rot)))
 mt.compose(v.set(ox+x*ca+z*sa,oy+y,oz+z*ca-x*sa),q,n.set(w,h,d))
 let {position:P,normal:N,uv:U}=geo.attributes,[ps,ns,cs,us,eds]=bufs,k=ps.length/3,c=rgb(col)
 for(let i=0;i<P.count;i++){
 v.fromBufferAttribute(P,i).applyMatrix4(mt);ps.push(v.x,v.y,v.z)
 n.fromBufferAttribute(N,i).applyQuaternion(q);ns.push(n.x,n.y,n.z);cs.push(c[0],c[1],c[2],e)
 let u=U.getX(i),t=U.getY(i)
 us.push(tex?tex[0]+u*tex[2]:-1,tex?tex[1]+t*tex[3]:-1)
 eds.push(geo==geomBox?u:.5,geo==geomBox?t:.5)
 }
 if(geo.index)for(let i of geo.index.array)idx.push(k+i);else for(let i=0;i<P.count;i++)idx.push(k+i)
}
const box=(x,y,z,w,h,d,c,e=0,r=0)=>shape(geomBox,x,y,z,w,h,d,c,e,r)
const face=(x,y,z,w,h,t,e=0,a=0,c='#ffffff')=>shape(plane,x,y,z,w,h,1,c,e,a,t)
function tube(x,y,z,r,h,c,e=0,rot=0,r2=r,s=12){
 let key=r2/r+'-'+s;shape(cyls[key]??=new T.CylinderGeometry(r2/r,1,1,s),x,y,z,r,h,r,c,e,rot)
}
function bar(A,B,r,c,e=0,s=7){
 let a=V(...A),b=V(...B),m=a.clone().lerp(b,.5),dir=b.sub(a)
 tube(...m.toArray(),r,dir.length(),c,e,new T.Quaternion().setFromUnitVectors(V(0,1,0),dir.normalize()),r,s)
}
function cable(points,r,c=black,e=0,steps=22){
 let a=new T.CatmullRomCurve3(points.map(p=>V(...p))).getPoints(steps)
 for(let i=1;i<a.length;i++)bar(a[i-1].toArray(),a[i].toArray(),r,c,e,5)
}
const noise=canvasTex(512,512,(g,w,h)=>{
 let I=g.createImageData(w,h);for(let i=0;i<I.data.length;i++)I.data[i]=i%4==3?255:255*rnd();g.putImageData(I,0,0)
})
noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=T.LinearFilter
const fogCode=`
uniform float flash;
uniform sampler2D noiseMap;
float ns(vec2 p){return texture2D(noiseMap,p/512.).r;}
vec3 mist(vec3 c,vec3 p){
 float d=distance(p,cameraPosition);
 float f=1.-exp(-max(0.,d-7.)*.004-max(0.,d-32.)*.033);
 vec3 haze=mix(vec3(.095,.17,.273),vec3(.026,.048,.113),smoothstep(2.,24.,p.y));
 return mix(c,haze+flash*.53,f);
}
float lightD(vec3 d){return 1./(1.+dot(d,d));}
float rectDist(vec3 p,vec3 center,vec3 size){return length(max(abs(p-center)-size,0.));}
`
const mat=new T.ShaderMaterial({uniforms:{atlas:uni(atlas),noiseMap:uni(noise),flash},vertexShader:`
 attribute vec4 tint;attribute vec2 edge;
 varying vec4 C;varying vec3 P,N;varying vec2 U,E;
 void main(){C=tint;P=position;N=normal;U=uv;E=edge;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`,fragmentShader:fogCode+`
 varying vec4 C;varying vec3 P,N;varying vec2 U,E;uniform sampler2D atlas;
 void main(){
 vec3 p=P,n=normalize(N),view=normalize(cameraPosition-p);
 if((max(abs(p.x),abs(p.z))>13.39||p.y>6.95&&p.z< -8.)&&dot(p.xz,cameraPosition.xz)>184.&&length(cameraPosition.xz)>18.)discard;
 vec3 base=C.rgb;if(U.x>=0.)base*=texture2D(atlas,U).rgb;
 float moon=max(0.,dot(n,normalize(vec3(.4,1.,-.42))));
 vec3 lit=vec3(.23,.31,.49)+vec3(.29,.36,.44)*moon+flash*.56;
 float inside=(1.-smoothstep(.0,.36,rectDist(p,vec3(3.,1.85,-3.48),vec3(5.90,1.64,3.39))));
 float store=rectDist(p,vec3(3.,2.7,-.28),vec3(5.6,.4,.8));
 float shop=1./(1.+.24*store*store);
 float pump=rectDist(p,vec3(-7.75,3.,1.4),vec3(3.85,1.35,3.65));
 float under=(1.-smoothstep(4.15,4.7,p.y))/(1.+.36*pump*pump);
 lit+=vec3(1.,.72,.40)*shop*(.61-.16*n.z);
 lit+=vec3(.79,.90,1.)*under*(.521+.12*n.y);
 lit=mix(lit,vec3(1.06,.936,.754)*(.84+.102*n.y+.08*n.z-.09*n.x)+vec3(.12,.24,.30)*smoothstep(-4.,-6.,p.z),inside);
 lit+=vec3(.15,.46,.59)*lightD(p-vec3(8.,1.7,.89))*1.7;
 lit+=vec3(1.,.16,.055)*lightD(p-vec3(5.58,2.48,.26))*.86;
 lit+=vec3(1.,.53,.16)*lightD((p-vec3(11.,4.,2.))*0.53)*1.4;
 float ao=.63+.37*smoothstep(.0,.69,p.y);
 if(inside>.5)ao=.80+.2*smoothstep(.21,.55,p.y);
 vec2 coords=vec2(p.x+p.z,p.y+p.z*.53);
 float patina=(ns(coords*27.)-.5)*.059+(ns(coords*3.)-.5)*.023;
 vec2 dd=min(E,1.-E)/max(fwidth(E),vec2(.00001));
 float edge=1.-smoothstep(.0,1.03,min(dd.x,dd.y));
 vec3 color=(base+patina)*lit*ao*(1.-edge*.185)+vec3(.063,.108,.173)*pow(1.-abs(dot(n,view)),4.);
 if(C.w>0.)color=mix(color,base*C.w,min(1.,C.w));
 if(C.w<0.)color+=vec3(.13,.25,.38)*pow(1.-abs(dot(n,view)),2.);
 gl_FragColor=vec4(mist(color,p),1.);
 }`})
function flush(){
 let geo=new T.BufferGeometry()
 for(let [i,key] of ['position','normal','tint','uv','edge'].entries())geo.setAttribute(key,new T.Float32BufferAttribute(bufs[i],[3,3,4,2,2][i]))
 geo.setIndex(idx);world.add(new T.Mesh(geo,mat));bufs=[[],[],[],[],[]];idx=[]
}
const soft=canvasTex(128,128,(g,w,h)=>{
 let grad=g.createRadialGradient(64,64,0,64,64,64)
 for(let [x,a] of [[0,1],[.08,.80],[.24,.42],[.55,.13],[1,0]])grad.addColorStop(x,'rgba(255,255,255,'+a+')')
 g.fillStyle=grad;g.fillRect(0,0,w,h)
})
function glow(x,y,z,size,c,power=.45){
 let s=new T.Sprite(new T.SpriteMaterial({map:soft,color:new T.Color().setRGB(...rgb(c)),transparent:true,depthWrite:false,opacity:power,blending:T.AdditiveBlending}))
 s.position.set(x,y,z);s.scale.setScalar(size);world.add(s)
}
function shade(x,y,z,w,d,power=.65){
 let s=new T.Mesh(plane,new T.MeshBasicMaterial({map:soft,color:0x01030b,opacity:power,transparent:true,depthWrite:false}))
 s.position.set(x,y,z);s.rotation.x=-PI/2;s.scale.set(w,d,1);scene.add(s)
}


// Printed packaging and period advertising
const palette=['#c52c19','#e68022','#e3b735','#298077','#19548a','#7c2741','#67402a','#7da42e']
const goods=palette.map((c,i)=>tile(112,144,(g,w,h)=>{
 rect(g,c,0,0,w,h);rect(g,cream,0,8,w,6);rect(g,cream,0,130,w,4)
 g.translate(56,67);g.rotate(-.14);print(g,['Cola','POP','CHIPS','MINT','ICE','FIZZ','JOE','LIME'][i],0,-8,38,white,103,'italic 900')
 print(g,'★',0,28,34,cream,75)
}))
function poster(title,subtitle,price,color,drink){
 return tile(260,354,(g,w,h)=>{
 rect(g,cream,0,0,w,h);rect(g,color,7,7,w-14,h-14);print(g,title,130,57,70,cream,226,'italic 900')
 print(g,subtitle,130,108,23,cream,215);sun(g,130,203,79)
 if(drink){rect(g,cream,91,154,78,104);rect(g,black,84,147,92,14);rect(g,'#af341d',91,181,78,52);print(g,'JOE',130,211,33,cream,71,'italic 900')}
 else for(let i=0;i<5;i++){g.fillStyle=[yellow,'#473424','#73b331','#603017',yellow][i];g.beginPath();g.ellipse(130,173+i*17,81,25-i*2,0,0,PI*2);g.fill()}
 print(g,price,130,309,57,cream,228,'italic 900')
 })
}
const ads=[poster('COFFEE','FRESH BREWED','99¢','#b92512',1),poster('BIG BITE','HOT & READY','$1.99','#b73415'),poster('ICE COLD','FOUNTAIN SODA','79¢','#076283',1)]
const soda=tile(256,576,(g,w,h)=>{
 rect(g,'#d12018',0,0,w,h)
 for(let i=0;i<16;i++){g.beginPath();g.fillStyle='#ee3623';g.arc(rnd()*256,rnd()*576,rnd()*57,0,7);g.fill()}
 g.translate(128,288);g.rotate(-PI/2+.19);print(g,'Cola',0,0,187,white,499,'italic 900','Georgia')
})
const doorDecal=label('P U S H',black,cream,192,64),coffee=label('FRESH COFFEE',cream,'#752416'),cold=label('ICE COLD DRINKS',white,'#007695',640,96,'italic 900')
const hz=[-PI/2,0,0],rx=[PI/2,0,0]
function fascia(x,y,z,width,logo,signW,a=0){
 local(x,y,z,a,()=>{
 box(0,0,0,width,1.05,.16,navy)
 for(let [o,b,c,k] of [[.47,.055,metal,0],[.355,.14,red,1.13],[.212,.083,yellow,1.25],[-.05,.40,cream,1.16],[-.307,.095,'#fa4419',1.22],[-.407,.11,'#9d1613',.96],[-.51,.055,steel,0]]){
 box(0,o,.09,width,b,.055,c,k)}
 for(let j=-width/2;j<=width/2+.01;j+=width/Math.ceil(width/2))box(j,0,.124,.018,1,.015,steel)
 if(logo){box(0,0,.15,signW+.14,1.13,.14,black);box(0,0,.223,signW+.04,1.045,.03,cream,1);face(0,0,.245,signW,1,logo,1.085)}
 })
}
// Concrete plinth and shop shell
box(3,.103,-3.22,13.42,.205,9.7,'#827e79')
for(let j=0;j<14;j++)box(-3.31+j*.968,.126,1.64,.953,.25,.2,j%3==0?'#a4916f':'#a9a59c')
for(let j=0;j<7;j++)box(-2.91+j*1.95,.209,.82,.018,.006,1.57,steel)
box(3,2,-7.04,12,.0+3.58,.24,steel)
box(-2.96,2,-3.54,.22,3.58,7,steel)
box(8.95,2,-5.13,.24,3.58,3.8,'#8a837b')
box(3,3.64,-3.25,12.72,.29,7.85,'#777782')
box(3,3.47,-3.4,12.1,.08,7.12,'#e9dabb')
for(let j=0;j<16;j++)box(-3.22+.829*j,3.84,-3.25,.065,.16,7.68,metal)
for(let j of [-7.12,.63])box(3,3.86,j,12.72,.24,.13,steel)
for(let j of [-3.33,9.33])box(j,3.86,-3.25,.13,.24,7.79,steel)
fascia(3,3.94,.67,12.87,storeLogo,7.85)
fascia(9.39,3.94,-3.22,7.91,fuelLogo,4.5,PI/2)
fascia(-3.39,3.94,-3.22,7.91,null,0,-PI/2)
for(let i=0;i<30;i++)for(let j=0;j<18;j++)
 box(-2.77+i*.397,.212,-6.76+j*.39,.389,.02,.384,pick(['#bbac94','#b7ab90','#c4b89e']))
for(let x of [-2.32,8.23]){
 box(x,1.84,0,1.53,3.32,.22,'#695e58')
 for(let i=0;i<4;i++)for(let j=0;j<9;j++)box(x-.554+i*.37,.398+j*.363,.129,.355,.348,.05,pick(['#aca193','#b4afa5','#c3bdb1']))
}
function windowFrame(x,z,width,sections,a=0){
 local(x,0,z,a,()=>{
 for(let [y,h,c] of [[.415,.39,navy],[.635,.065,metal],[.716,.07,red],[2.91,.055,navy],[3.35,.14,navy]])box(0,y,0,width,h,.155,c)
 for(let i=0;i<=sections;i++){
 let xx=-width/2+i*width/sections;box(xx,1.98,0,.086,2.92,.17,navy);box(xx-.022,1.98,.086,.018,2.92,.012,metal)}
 box(0,3.414,.27,width,.055,.106,cream,1.5)
 })
}
windowFrame(.195,0,3.6,2);windowFrame(5.67,0,3.6,2);windowFrame(8.96,-1.56,3.32,2,PI/2)
for(let x of [2.01,3.86]){
 box(x,1.85,0,.116,3.28,.19,navy);box(x,1.85,.096,.055,3.28,.023,metal)
}
box(2.94,3.07,0,1.84,.79,.19,navy)
face(2.94,3.036,.104,1.75,.493,label('OPEN  24  HOURS',cream,'#ac2418'),1.04)
for(let x of [2.49,3.4]){
 for(let y of [.32,2.59,1.13])box(x,y,0,.903,.104,.096,steel)
 for(let k of [-1,1])box(x+k*.433,1.455,0,.046,2.32,.096,navy)
 box(x,1.137,.061,.858,.042,.03,red);face(x,1.52,.066,.29,.095,doorDecal)
 tube(x+(x<3?.33:-.33),1.36,.12,.027,.4,metal)
}
box(2.95,.224,.643,1.91,.019,.95,black)
face(2.95,.237,.64,1.52,.42,label('WELCOME',metal,navy),0,hz)
face(5.63,2.39,.13,1.48,.612,openSign,1.5);glow(5.63,2.39,.22,2.57,'#ff2412',.31)
for(let [x,y,id] of [[-1.03,2.07,0],[1.53,1.94,2],[4.36,1.67,1],[6.98,2.07,2]]){
 face(x,y,.105,.64,.9,ads[id],.62)
}
for(let i=0;i<3;i++)face(9.115,2.17,-3.98-i, .81,1.14,ads[i],.37,PI/2)
for(let x of [-1.73,1.31,4.52,7.54])for(let z of [-5.85,-3.36,-.96]){
 box(x,3.404,z,2.12,.09,.42,steel);box(x,3.35,z,1.94,.05,.341,white,1.53)
}
for(let x of [-2,.48,3,5.52,8]){box(x,3.421,.32,2.23,.052,.16,cream,1.53);glow(x,3.31,.51,2.84,'#ffc361',.29)}
function hvac(x,y,z){
 box(x,y+.09,z,1.71,.19,1.02,black);box(x,y+.6,z,1.64,.97,.92,'#9aa6b1')
 box(x,y+1.11,z,1.71,.093,1,metal)
 tube(x-.28,y+.62,z+.478,.43,.065,navy,0,rx,.43,32)
 for(let j=0;j<6;j++)box(x-.28,y+.62,z+.523,.105,.75,.016,steel,0,[0,0,j*PI/6])
 for(let j=-6;j<=6;j++)box(x-.28,y+.62+j*.062,z+.54,Math.sqrt(.17-j*j*.00384)*2,.021,.018,black)
 tube(x-.28,y+.62,z+.573,.085,.064,black,0,rx)
 for(let j=0;j<9;j++)box(x+.52,y+.38+j*.051,z+.468,.37,.021,.026,navy)
 box(x+.52,y+.93,z+.48,.28,.066,.025,'#16658d')
}
for(let x of [.3,2.25]){
 hvac(x,3.93,-5.04);cable([[x,4.13,-5.5],[x,3.99,-6.25],[x+3,3.98,-6.67],[6,3.96,-6],[6,3.95,-3]],.056,steel)
}
for(let x of [6.2,7.12,-1.93]){tube(x,4.08,-4.5,.142,.49,steel);tube(x,4.39,-4.5,.28,.17,metal,0,0,.09)}
flush()
// Aisles and checkout
function product(x,y,z,id,bottle){
 let c=palette[id],h=.201+rnd()*.035
 if(bottle){
 tube(x,y+.095,z,.063,.19,c,0,0,.062,7);tube(x,y+.212,z,.062,.05,c,0,0,.031,7);tube(x,y+.25,z,.03,.048,cream,0,0,.03,6)
 face(x,y+.104,z+.064,.102,.129,goods[id],.4)
 }else{box(x,y+h/2,z,.151,h,.135,c);face(x,y+h/2,z+.069,.148,h,goods[id],.39)}
}
function shelf(x,z,a,width,h,rows,fridge=false){
 local(x,0,z,a,()=>{
 box(0,.232+h/2,-.19,width,h,.13,fridge?navy:'#a08b72')
 for(let k of [-1,1])box(k*width/2,.23+h/2,0,.049,h,.54,fridge?steel:'#c4b388')
 box(0,.31,0,width,.18,.5,navy)
 for(let j=0;j<rows;j++){
 let y=.418+(h-.39)*j/rows
 box(0,y,0,width,.04,.51,'#e9d6b6');box(0,y-.015,.265,width,.064,.023,fridge?teal:'#a8311a')
 let count=Math.floor(width/.18)
 for(let i=0;i<count;i++){
 let xx=-width/2+(i+.5)*width/count,id=(Math.floor(i/3)+j*3+Math.floor(x*8)+80)%8
 if(rnd()>.047)product(xx,y+.022,.158,id,fridge||j==1)
 if(i%3==1)box(xx,y,.283,.136,.042,.014,cream,.54)
 }
 }
 if(!fridge){
 for(let side of [-1,1]){
 face(side*(width/2+.03),1.08,0,.44,.64,ads[(Math.floor(Math.abs(z*3))+Math.abs(Math.round(x)))%3],.27,side*PI/2)
 box(side*(width/2+.03),.40,0,.022,.153,.527,navy)
 box(side*(width/2+.03),1.672,0,.022,.068,.527,red)
 }
 }
 if(fridge){
 for(let k of [-1,1])box(k*(width/2-.039),.23+h/2,.287,.033,h-.15,.03,'#bcfaff',1.31)
 box(0,h+.07,0,width,.272,.61,teal);face(0,h+.07,.311,width-.055,.218,cold,1.13)
 box(width*.38,1.24,.35,.047,.53,.076,steel)
 }
 })
 shade(x,.229,z,width*1.6,1.3,.8)
}
for(let j=0;j<6;j++)shelf(-1.81+j*1.91,-6.49,0,1.87,2.62,6,true)
for(let x of [-.34,5.96])for(let z of [-4.41,-2.51]){
 shelf(x,z,0,3.14,1.57,4);shelf(x,z-.412,PI,3.14,1.57,4)
}
shelf(8.54,-4.69,-PI/2,2.51,2.03,5)
for(let [x,txt] of [[.3,'SNACKS'],[5.9,'GROCERIES']]){
 let sign=label(txt,cream,'#a92916',448,108)
 for(let z of [-2.58,-4.55]){
 for(let j of [-.623,.623])bar([x+j,3.41,z],[x+j,2.856,z],.012,black)
 box(x,2.67,z,1.74,.46,.094,navy);face(x,2.67,z+.051,1.696,.41,sign,.95);face(x,2.67,z-.051,1.696,.41,sign,.95,PI)
 }}
shelf(5.93,-.58,0,2.97,1.22,3)
box(.336,.69,-.814,3.54,.94,.78,'#af5d31')
box(.336,1.19,-.814,3.67,.105,.903,'#e7d4aa')
for(let x of [-.63,.66]){
 box(x,1.274,-.81,.53,.082,.374,navy);box(x,1.45,-.81,.081,.32,.077,black);box(x,1.645,-.81,.59,.38,.102,navy)
 box(x,1.645,-.755,.53,.305,.014,'#71d8ee',1.04);box(x,1.645,-.867,.53,.305,.014,'#529cac',1)
}
for(let x of [-2.36,-1.71,.29,6,7.34]){bar([x,3.4,-1.51],[x,2.77,-1.51],.013,black);face(x,2.45,-1.51,.462,.653,ads[Math.floor(rnd()*3)],.8)}
for(let i=0;i<6;i++)product(1.28+i*.146,1.247,-.617,3,true)
face(.3,.891,-.418,1.72,.289,coffee,.8)
for(let x of [-2.43,8.27]){
 box(x,1.36,.61,1.1,2.29,.836,x<0?red:'#146392')
 box(x,.312,.61,1.16,.17,.866,navy)
 if(x<0){face(x-.152,1.414,1.035,.736,1.891,soda,1.25);box(x+.365,1.44,1.041,.25,1.716,.056,black)
 for(let j=0;j<7;j++)box(x+.365,1.15+j*.086,1.08,.172,.056,.024,palette[j],1.35)
 box(x+.366,1.968,1.08,.173,.093,.022,'#a1ffde',1.25)
 }else{
 box(x,1.5,1.036,1.01,1.78,.04,'#93d9ec',1.35);face(x,2.318,1.061,1,.164,cold,1.28)
 for(let j=0;j<4;j++){box(x,.87+j*.335,1.137,1.02,.056,.164,navy)
 for(let i=0;i<6;i++)product(x-.412+i*.166,.91+j*.335,1.14,(i+j)%8,true)}
 glow(x,1.69,1.29,2.24,'#77daff',.42)}
 box(x,.585,1.071,.691,.178,.074,black);shade(x,.217,.8,2,1.41)
}
flush()


// Filling station
const fuelScreen=tile(384,320,(g,w,h)=>{
 rect(g,'#252531',0,0,w,h)
 for(let i=0;i<2;i++){
 rect(g,'#cfe4b6',22,22+i*85,340,72);print(g,['$','GAL'][i],68,61+i*85,36,black,72);print(g,['18.49','14.22'][i],235,61+i*85,65,black,213,'bold','monospace')}
 for(let i=0;i<3;i++){rect(g,[yellow,'#f37619','#4fba83'][i],21+i*118,213,106,86);print(g,['87','89','93'][i],73+i*118,260,54,black)}
})
function bollard(x,z,y=.0){
 tube(x,y+.043,z,.123,.084,black);tube(x,y+.484,z,.076,.90,'#cc8d22');for(let k of [.63,.79])tube(x,y+k,z,.078,.073,black);tube(x,y+.934,z,.082,.043,metal)
 shade(x,y+.006,z,.65,.55)
}
function cone(x,z){
 box(x,.046,z,.503,.088,.503,'#512e2b',0,.21)
 tube(x,.393,z,.206,.65,'#fe5012',0,0,.041)
 tube(x,.46,z,.132,.131,'#fff1d6',.7,0,.094)
 shade(x,.005,z,.96,.85)
}
box(-7.78,4.49,1.185,8.52,.29,7.59,steel)
box(-7.78,4.335,1.185,8.336,.069,7.456,'#abd0d3')
for(let i=0;i<12;i++)box(-11.76+i*.72,4.675,1.185,.047,.107,7.51,metal)
for(let [x,z,a,w] of [[-7.78,4.987,0,8.65],[-7.78,-2.607,PI,8.65],[-3.52,1.19,PI/2,7.61],[-12.04,1.19,-PI/2,7.61]])fascia(x,4.78,z,w,a==0?fuelLogo:null,4.64,a)
for(let x of [-10.84,-7.77,-4.76])for(let z of [-1.43,1.18,3.79]){
 box(x,4.28,z,1.285,.094,.58,navy);box(x,4.219,z,1.142,.056,.469,'#ecffff',1.62);glow(x,4.05,z,3.81,'#aadcff',.39)
}
for(let [j,x] of [-10.21,-5.46].entries()){
 box(x,.102,1.35,1.33,.197,5.045,'#8a949e')
 for(let k of [-1,1]){box(x+k*.65,.104,1.35,.049,.137,5.06,yellow);box(x,.109,1.35+k*2.51,1.335,.133,.052,yellow)}
 shade(x,.012,1.32,2.8,7,.93)
 box(x,2.22,.844,.52,4.158,.55,'#cbced1')
 for(let k of [.41,2.91,3.1])box(x,k,.844,.54,.118,.57,red)
 box(x,3.56,.844,.68,.68,.671,red);face(x,3.56,1.191,.58,.58,label('0'+(j+1),cream,red,128,128),1.05)
 for(let [k,z] of [2.43,-.309].entries()){
 local(x,.20,z,k*PI,()=>{
 box(0,.099,0,1.042,.2,.678,navy);box(0,.677,0,.868,1.082,.586,red)
 box(0,1.534,0,.994,.978,.649,'#e9ded0')
 box(0,2.058,0,1.04,.135,.691,red);box(0,1.955,0,1,.054,.666,yellow,1.14)
 face(0,1.513,.33,.822,.69,fuelScreen,1.09)
 face(0,.674,.30,.811,.187,fuelLogo,1.08)
 for(let side of [-1,1]){
 cable([[.42*side,1.94,0],[.752*side,1.632,0],[.753*side,.289,.061],[.55*side,.241,.162],[.527*side,1.25,.228]],.043,black)
 box(.504*side,1.229,.17,.115,.4,.138,navy,0,[0,0,-side*.196])
 box(.527*side,1.29,.228,.088,.23,.097,side>0?teal:yellow)
 }
 })
 shade(x,.206,z,1.8,1.29)
 }
 for(let z of [3.622,-.981])bollard(x,z,.203)
}
for(let x of [-2.95,-1.36,1.44,4.39,7.39,9.08])bollard(x,1.391,.212)
for(let [x,z] of [[10,1.73],[10.23,.62],[8.86,5.27],[-3.67,4.91],[-4.39,5.18],[-12.23,-3.5]])cone(x,z)
let poleX=11.28
box(poleX,.15,1.82,1.361,.30,1.01,steel)
for(let x of [poleX-.442,poleX+.442]){box(x,3.48,1.54,.211,6.86,.134,steel);for(let y of [.431,.66,.89])box(x,y,1.54,.219,.098,.241,yellow)}
let crest=tile(512,396,(g,w,h)=>{rect(g,cream,0,0,w,h);sun(g,256,145,126);print(g,'NIGHTFALL',256,327,93,'#ae170e',478,'italic 900')})
local(poleX,0,1.82,.052,()=>{
 for(let [y,w,h,t] of [[6.57,2.621,2.031,crest],[4.17,2.221,2.422,prices],[2.601,2.224,.511,label('24 HRS',cream,red)]]){
 box(0,y,0,w+.159,h+.142,.344,navy);box(0,y,0,w+.076,h+.068,.364,metal)
 face(0,y,.191,w,h,t,1.16);face(0,y,-.191,w,h,t,1.16,PI)}
})
glow(poleX,6.51,2.14,4.79,'#ffb264',.246)
function bin(x,z){
 tube(x,.623,z,.33,.821,navy,0,0,.354);tube(x,1.044,z,.386,.153,steel);tube(x,1.163,z,.36,.105,black,0,0,.28)
 box(x,1.056,z+.345,.482,.122,.095,black);shade(x,.216,z,1.52,1.27)
}
bin(6.867,.8);bin(-1.661,.641)
for(let [x,z] of [[4.91,1],[.09,1.045]]){
 for(let s of [-1,1])box(x,.724,z+s*.206,.697,1.01,.076,'#59392a',0,[-s*.308,0,0])
 face(x,.73,z+.251,.615,.882,ads[x>2?0:1],.49,[-.308,0,0])
 shade(x,.215,z,1.61,1.044)
}
for(let j=0;j<3;j++){
 let x=6.54+j*.804
 box(x,.428,-7.57,.763,.516,.694,'#80583d');box(x,.69,-7.57,.785,.064,.712,black)
}
for(let z of [-6.42,-6.87]){tube(9.222,2.025,z,.062,3.691,steel)}
for(let i=0;i<12;i++)bar([9.222,.52+i*.291,-6.42],[9.222,.52+i*.291,-6.87],.035,metal)
box(2.45,1.482,-7.201,1.609,2.55,.116,navy)
face(2.45,1.79,-7.27,1.114,.297,label('STAFF ONLY',cream,red),.65,PI)
box(2.93,1.32,-7.31,.287,.052,.052,metal)
box(2.44,2.981,-7.324,.96,.1,.16,cream,1.31);glow(2.44,2.88,-7.55,3.85,'#ffae53',.77)
for(let x of [-.785,-1.427])tube(x,1.937,-7.194,.093,3.721,steel)
for(let x of [5.55,7.41])hvac(x,.22,-7.623)
flush()
// Old pickup
function truck(x,z,a){
 local(x,0,z,a,()=>{
 const blue='#305d74',trim='#8799a4',tire='#10121a',glass='#142838'
 box(0,.488,0,1.74,.231,4.552,tire)
 box(0,.786,.01,1.929,.478,4.561,blue)
 box(0,1.01,.15,1.94,.058,4.189,trim)
 box(0,1.153,-1.492,1.906,.223,1.513,blue)
 box(0,1.412,-.046,1.784,.659,1.63,glass,-1)
 box(0,1.797,-.046,1.895,.122,1.784,blue)
 box(0,1.867,-.046,1.746,.055,1.638,trim)
 box(0,1.2,1.479,1.809,.185,1.531,tire)
 box(0,1.232,2.223,1.909,.481,.131,blue)
 face(0,1.16,2.3,.84,.188,label('R A N G E R',metal,blue))
 for(let k of [-1,1]){
 box(.898*k,1.26,1.491,.143,.42,1.546,blue)
 box(.898*k,1.484,1.491,.161,.044,1.563,trim)
 for(let l of [-.799,.712,.324])box(.889*k,1.444,l,.096,.689,.076,blue)
 box(.929*k,1.194,-.031,.044,.235,1.646,blue);box(.966*k,1.1,.384,.039,.046,.265,trim)
 box(1.038*k,1.38,-.616,.276,.188,.188,tire)
 box(.966*k,.864,-.05,.022,.07,1.992,trim)
 box(.969*k,.981,.63,.031,.332,.021,navy)
 for(let j of [-1.486,1.501]){
 for(let i=0;i<8;i++){
 let b=i*PI/8,angle=(i+.5)*PI/8
 box(.986*k,.443+Math.sin(angle)*.497,j+.497*Math.cos(angle),.091,.048,.213,trim,0,[-angle,0,0])
 }
 for(let l=0;l<6;l++)tube(1.127*k,.444+.144*Math.sin(l*PI/3),j+.144*Math.cos(l*PI/3),.022,.027,metal,0,[0,0,PI/2],.022,6)
 tube(.913*k,.444,j,.437,.258,tire,0,[0,0,PI/2],.437,24)
 tube(1.054*k,.444,j,.265,.061,trim,0,[0,0,PI/2],.265,18)
 tube(1.089*k,.444,j,.174,.062,navy,0,[0,0,PI/2])
 tube(1.125*k,.444,j,.1,.044,metal,0,[0,0,PI/2])
 }
 box(k*.807,1.067,2.316,.205,.333,.043,'#ff2414',1.53)
 box(k*.807,.86,2.316,.205,.084,.042,yellow,1.15)
 box(k*.663,.983,-2.295,.419,.203,.073,cream,1.25)
 box(0,.592,k*2.311,2,.192,.184,steel)
 }
 face(0,.781,2.307,.51,.193,label('JH  0929',black,cream,256,96),.76)
 })
 for(let k of [-1,1])glow(x+k*.807*Math.cos(a)+2.39*Math.sin(a),1.077,z+2.39*Math.cos(a)-k*.807*Math.sin(a),1.674,'#ff1c04',.78)
 shade(x,.011,z,4.76,7.17,1)
}
truck(-8.011,2.87,-.068)
// A trail of muddy shoes, an abandoned drink and a notice board
for(let i=0;i<9;i++){
 let x=2.96+Math.sin(i*.81)*.241+(i%2?.111:-.111),z=-.61-i*.483
 local(x,0,z,(i%2?.14:-.14)-Math.cos(i*.81)*.19,()=>{
 for(let j=0;j<6;j++)box(0,.225,j*.038,.094-j*.004,.003,.023,'#53382c')
 box(0,.225,.283,.064,.003,.067,'#482e25')
 })
}
for(let i=0;i<3;i++){
 let x=3.73-i*.284,z=-3.22-i*.312
 tube(x,.289,z,.066,.211,i?red:teal,0,rx);tube(x,.289,z+.11,.062,.015,metal,0,rx)
 shade(x,.229,z,.389,.38)
}
box(-2.776,1.91,-3.784,.081,1.661,3.65,'#885334')
for(let j=0;j<10;j++)face(-2.725,1.52+(j%2)*.712,-5.13+Math.floor(j/2)*.669,.49,.651,ads[j%3],.27,PI/2)
for(let j=0;j<4;j++){
 let x=-2.65+j*.533
 box(x,.509,-6.245,.516,.55,.479,'#9c7046');box(x,.789,-6.245,.074,.01,.479,'#d19a60')
}
for(let j=0;j<2;j++){
 let x=8.17+j*.284
 box(x,.45,-1.82,.26,.424,.343,'#8c3b1e')
}
flush()
// Power grid, road and trees
for(let [x,z] of [[-15.36,4.95],[-12.18,-8.11],[8.55,-9.85],[20.01,-9.61],[17.13,12.81],[-18.05,19.88]]){
 tube(x,4.631,z,.157,9.26,'#473e42',0,0,.107)
 for(let y of [7.52,8.87]){box(x,y,z,2.75,.163,.166,'#423b42')
 for(let j of [-1,0,1])tube(x+j,y+.17,z,.083,.298,steel)}
 for(let y of [.66,1.15,1.64])tube(x,y,z,.167,.21,yellow)
 for(let j of [-1,1]){tube(x+.35*j,7.1,z,.245,.807,'#596473');tube(x+.35*j,7.51,z,.27,.067,steel)}
}
for(let [x,z,b,d] of [[-15.36,4.95,-12.18,-8.11],[-12.18,-8.11,8.55,-9.85],[8.55,-9.85,20.01,-9.61],[20.01,-9.61,17.13,12.81],[-18.05,19.88,-15.36,4.95]]){
 for(let i=0;i<4;i++){
 let dx=i%3-1,y=i==3?7.72:9.06
 cable([[x+dx,y,z],[(x+b)/2+dx,y-1.1-rnd()*1.09,(z+d)/2],[b+dx,y,d]],.019,black,0,19)}
}
for(let [x,z,s] of [[-14.15,7,1],[13.2,-3,-1],[-3,-9,1],[-19,-13,1]]){
 tube(x,3.07,z,.091,6.14,steel);tube(x,.627,z,.166,1.249,navy)
 cable([[x,6,z],[x+s*.08,6.34,z],[x+s*.464,6.576,z],[x+s*1.82,6.61,z]],.071,steel)
 box(x+s*1.88,6.54,z,1.025,.165,.513,navy);box(x+s*1.88,6.445,z,.852,.094,.455,cream,1.68)
 glow(x+s*1.88,6.299,z,6.12,'#ffad4a',.51);glow(x+s*1.88,6.292,z,1.61,'#ffdc96',.84)
}
for(let i=-10;i<=10;i++){
 for(let j of [0,1]){
 let x=j?-15.5:i*1.43,z=j?i*1.42:-11.334
 box(x,.997,z,.113,1.994,.126,steel)
 for(let k=0;k<8;k++)box(x+(j?0:k*.179),.88,z+(j?k*.179:0),j?.059:.145,1.746,j?.145:.059,'#353745')
 }
}
for(let i=0;i<170;i++){
 let a=i*2.4,d=26+18*rnd(),x=Math.sin(a)*d,z=Math.cos(a)*d
 
 let h=6+rnd()*14,c=pick(['#0b1820','#0a1920','#0f2121','#0e1821'])
 tube(x,h*.29,z,.217,h*.58,black,0,0,.128,6)
 for(let j=0;j<6;j++)tube(x,h*(.31+j*.109),z,h*(.217-j*.024),h*.354,c,0,rnd(),.013,8)
}
flush()


// The glass keeps the interior visible while picking up streaks from the street.
const panes=new T.ShaderMaterial({side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{noiseMap:uni(noise),time,wet},
vertexShader:`varying vec3 pt;varying vec2 uv0;void main(){pt=(modelMatrix*vec4(position,1.)).xyz;uv0=uv;gl_Position=projectionMatrix*viewMatrix*vec4(pt,1.);}`,
fragmentShader:`varying vec3 pt;varying vec2 uv0;uniform sampler2D noiseMap;uniform float time,wet;
void main(){
 vec3 eye=normalize(cameraPosition-pt);
 float v=abs(pt.x>8.9?eye.x:eye.z);
 vec2 xy=vec2(pt.x+pt.z,pt.y);
 float n=texture2D(noiseMap,xy*vec2(.094,.005)).r;
 float smear=smoothstep(.76,.98,n);
 float stripe=smoothstep(.7,1.,sin(xy.x*2.8-pt.y*1.45+eye.x*12.));
 float beading=smoothstep(.88,.96,texture2D(noiseMap,xy*.16).r);
 gl_FragColor=vec4(.43,.71,.96,.048+.14*pow(1.-v,2.)+stripe*.055+wet*(smear*.097+beading*.21));
}`})
for(let [x,y,z,w,h,a] of [[.19,2,.013,3.54,2.62,0],[5.66,2,.013,3.54,2.62,0],[2.94,1.47,.011,1.82,2.21,0],[8.96,2,-1.56,3.32,2.62,PI/2]]){
 let sheet=new T.Mesh(plane,panes);sheet.position.set(x,y,z);sheet.scale.set(w,h,1);sheet.rotation.y=a;world.add(sheet)
}
// Drain grilles, access covers, and conduit
for(let x of [-2.23,3.93,8.063]){
 box(x,.007,1.971,.761,.012,.324,black)
 for(let i=0;i<13;i++)box(x-.347+i*.0575,.017,1.971,.029,.018,.302,steel)
}
for(let [x,z] of [[-2.73,7.45],[8.31,9.781],[-11.75,5.61]]){
 tube(x,.012,z,.524,.023,navy,0,0,.524,36)
 tube(x,.026,z,.458,.013,steel,0,0,.458,36)
 tube(x,.036,z,.431,.013,navy,0,0,.431,36)
 for(let j=-4;j<=4;j++)box(x,.044,z+j*.083,Math.sqrt(.174-j*j*.00689)*2,.01,.023,steel)
}
for(let j=0;j<3;j++){
 cable([[.32+j*.24,4.23,-4.61],[.35+j*.245,4.02,-3.82],[3.71,4.02,-3.43+j*.16],[4.373+j*.167,4.04,-2.961],[4.429+j*.159,4.02,-1.39]],.053,metal)
}
box(4.66,4.112,-1.42,.82,.388,.573,steel)
box(4.66,4.33,-1.42,.89,.061,.621,metal)
for(let j=0;j<4;j++)box(4.66,4.04+j*.063,-1.127,.523,.024,.021,navy)
flush()
// Reflected geometry shares the live camera. The road reads its reflection in screen space.
let mirror=new T.WebGLRenderTarget(1,1,{minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
const ground=new T.Mesh(new T.PlaneGeometry(190,190),new T.ShaderMaterial({
 uniforms:{time,wet,flash,noiseMap:uni(noise),ref:uni(mirror.texture),res},
 vertexShader:`varying vec3 pos;void main(){pos=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);}`,
 fragmentShader:fogCode+`
 uniform float time,wet;uniform vec2 res;uniform sampler2D ref;varying vec3 pos;
 float line(float v,float width){return 1.-smoothstep(width,width+max(.006,fwidth(v)*.68),abs(v));}
 float ring(vec2 uv){
 vec2 q=floor(uv);float r=ns(q*7.);
 float f=fract(time*1.86+r*19.);
 vec2 coord=fract(uv)-.5+.45*(texture2D(noiseMap,q/512.).gb-.5);
 return step(.63,r)*line(length(coord)-f*.32,.007)*(1.-f)*.16;
 }
 void main(){
 vec2 p=pos.xz;float x=p.x,z=p.y;
 float grain=ns(p*144.)-.5;
 float bumps=ns(p*48.)-.5;
 float rough=ns(p*9.)-.5;
 float rain=wet*ring(p*1.85);
 float t=ns(p*1.36)*.32+ns(p*.54)*.52+ns(p*.14)*.16;
 float smoothness=smoothstep(.32,.696,t+rough*.093+bumps*.124);
 float d=distance(cameraPosition,pos);
 float lit=lightD(vec3((p-vec2(3.,1.))*vec2(.146,.339),0.));
 float lamp=lightD(vec3((p-vec2(-7.7,1.))*.257,0.));
 vec3 light=vec3(.275,.349,.51)+lit*vec3(.61,.39,.196)+lamp*vec3(.626,.743,.81)+flash*.52;
 light+=vec3(.79,.4,.131)*(lightD(vec3((p-vec2(11.,-.731))*.339,0.))+lightD(vec3((p-vec2(-12.,7.))*.31,0.)));
 float paint=0.;
 if(x>-3.39&&x<9.414&&z>2.01&&z<7.12){
 paint=max(line(mod(x+3.4,3.14)-.08,.059),line(z-2.2,.055));
 if(abs(x-1.32)<1.495)paint=max(paint,line(mod(x+z*.44,1.)-.5,.143));
 }
 if(abs(x)<11.&&z>8.1&&z<9.91)paint=max(paint,line(mod(x+.321,.781)-.39,.255)*line(x-2.,4.23));
 paint=max(paint,line(z-10.21,.087)+line(z-18.,.082));
 float gold=max(line(abs(z-14.06)-.139,.063),line(abs(x+7.824)-3.73,.059)*line(z-1.4,4.26));
 float cover=smoothstep(.178,.44,ns(p*22.)*.69+.31*ns(p*5.2));
 vec3 asphalt=vec3(.128,.157,.194)+grain*.132+bumps*.087+rough*.069+(t-.5)*.106;
 vec3 diffuse=asphalt+cover*(paint*.592+gold*vec3(.9,.55,.076));
 vec2 uv=gl_FragCoord.xy/res;
 vec2 wave=texture2D(noiseMap,p*vec2(8.,39.)/512.).gb-.5;
 vec2 rip=wave*.021+vec2(bumps,grain)*.013+rough*.008+rain*.151;
 uv+=rip*vec2(.67,1.22)*(1.43-smoothness)*min(1.,14./d);
 vec3 mirrorColor=texture2D(ref,clamp(uv,.003,.997),.24+1.38*(1.-smoothness)).rgb;
 float fresnel=1.-abs(normalize(cameraPosition-pos).y);
 vec3 col=diffuse*light*(1.-smoothness*.44)+mirrorColor*(.245+smoothness*.635+fresnel*.107)+rain*(.34+mirrorColor*.9);
 gl_FragColor=vec4(mist(col,pos),1.);
 }`}))
ground.rotation.x=-PI/2;scene.add(ground)
const sky=new T.Mesh(new T.SphereGeometry(104,40,20),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{noiseMap:uni(noise),flash,time},vertexShader:`varying vec3 ray;void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:fogCode+`varying vec3 ray;uniform float time;void main(){
 vec3 dir=normalize(ray);vec2 uv=dir.xz/(max(.01,abs(dir.y))+.15)*4.+time*.006;
 float f=ns(uv)*.51+ns(uv*2.17)*.24+ns(uv*4.53)*.14+ns(uv*9.26)*.074+ns(uv*19.)*.036;
 vec3 sky=mix(vec3(.102,.186,.30),vec3(.019,.035,.094),smoothstep(0.,.5,abs(dir.y)));
 gl_FragColor=vec4((sky+flash*.67)*(.57+f*.93),1.);
 }`}))
scene.add(sky)
// Rooftops mask rainfall
const rainGeo=new T.BufferGeometry(),drops=[]
for(let i=0;i<13500;i++){
 let x=rnd()*43-21,z=rnd()*38-17,t=rnd(),y=rnd()*14
 drops.push(x,y,z,t,x,y,z,t+2)
}
rainGeo.setAttribute('position',new T.Float32BufferAttribute(drops,4))
let arr=rainGeo.getAttribute('position')
rainGeo.setAttribute('position',new T.InterleavedBufferAttribute(new T.InterleavedBuffer(arr.array,4),3,0))
rainGeo.setAttribute('r',new T.InterleavedBufferAttribute(rainGeo.getAttribute('position').data,1,3))
const rain=new T.LineSegments(rainGeo,new T.ShaderMaterial({
 uniforms:{time,wet},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute float r;uniform float time;varying float alpha;
 void main(){
 float k=mod(r,2.),end=step(2.,r);vec3 p=position;
 p.y=mod(position.y-time*(7.5+4.1*k),14.)+end*(.109+.214*k);
 p.x+=.136*p.y;
 float h=0.;
 if(p.x>-3.35&&p.x<9.45&&p.z>-7.2&&p.z<.81)h=4.14;
 if(p.x>-12.17&&p.x< -3.44&&p.z>-2.69&&p.z<5.06)h=5.06;
 float d=distance(cameraPosition,p);
 alpha=step(h,p.y)*(.032+k*k*.195)*(1.-end*.64)*smoothstep(.6,3.,d)*(1.-smoothstep(24.,49.,d));
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
 }`,fragmentShader:`varying float alpha;uniform float wet;void main(){gl_FragColor=vec4(.59,.784,1.,alpha*wet);}`
}))
rain.frustumCulled=false;scene.add(rain)
// Post processing in display color space
const rt=new T.WebGLRenderTarget(1,1,{samples:Math.min(gl.capabilities.maxSamples||0,4),minFilter:T.LinearMipmapLinearFilter,generateMipmaps:true})
rt.depthTexture=new T.DepthTexture(1,1,T.UnsignedIntType)
const post=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1)
post.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
 uniforms:{source:uni(rt.texture),depthTex:uni(rt.depthTexture),res,noiseMap:uni(noise)},vertexShader:`varying vec2 U;void main(){U=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`varying vec2 U;uniform sampler2D source,noiseMap;uniform vec2 res;
 uniform sampler2D depthTex;
 float depth(vec2 pos){
 float z=texture2D(depthTex,pos).r;
 return 4.725/(135.-134.965*z);
 }
 float occlusion(){
 float z=depth(U),r=clamp(res.y*.26/z,3.,39.);
 float occ=0.;
 float phase=texture2D(noiseMap,gl_FragCoord.xy/512.).g*6.28;
 vec2 dir=vec2(cos(phase),sin(phase));
 for(int i=0;i<7;i++){
 dir=mat2(.62349,-.78183,.78183,.62349)*dir;
 vec2 dv=dir*r*(.21+.122*float(i))/res;
 float a=z-depth(U+dv),b=z-depth(U-dv);
 vec2 shadow=smoothstep(vec2(.013),vec2(.16),vec2(a,b))*(1.-smoothstep(vec2(.17),vec2(.83),vec2(a,b)));
 occ+=max(shadow.x,shadow.y)*smoothstep(.0,.12,a+b);
 }
 return 1.-.053*occ;
 }
 vec3 glow(vec2 uv,float level){
 vec3 c=texture2D(source,uv,level).rgb;
 return max(vec3(0.),c-.41)*max(max(c.r,c.g),c.b);
 }
 void main(){
 vec3 c=texture2D(source,U).rgb;
 vec3 bloom=glow(U,2.6)*.2+glow(U,4.4)*.38+glow(U,6.2)*.45;
 c*=occlusion();c+=bloom*.82;
 c=pow(max(c,0.),vec3(1.075,1.059,1.031));
 c*=1.035-.91*pow(distance(U,vec2(.5)),2.96);
 c+=(texture2D(noiseMap,gl_FragCoord.xy/512.).r-.5)*.021;
 gl_FragColor=vec4(c,1.);
 }`
})))


const icons={
 overview:'M2 7l10-5 10 5-10 5z M2 12l10 5 10-5 M2 17l10 5 10-5',
 pump:'M3 21h12M5 21V5q0-2 2-2h5q2 0 2 2v16M5 10h9m0 3h1q2 0 2 2v2a2 2 0 0 0 4 0V9l-4-4m2 2v3h2',
 shop:'M4 11v10h16V11M3 9l2-6h14l2 6M3 9a3 3 0 0 0 6 0a3 3 0 0 0 6 0a3 3 0 0 0 6 0M9 21v-6h6v6',
 aisle:'M4 21V4l12-2v19M16 5h4v16M2 21h20M12 12v1',
 roof:'M3 6V3h3m12 0h3v3M3 18v3h3m12 0h3v-3 M6 12l6-5 6 5-6 5z',
 spin:'M8 17c-4-.7-6-2.4-6-5 0-3 4-5 10-5s10 2 10 5c0 2.3-2 4-6 5M8 14v5l-4 1 M12 3v18',
 mute:'M11 4L6 9H2v6h4l5 5z M16 10l5 5m0-5l-5 5',
 sound:'M11 4L6 9H2v6h4l5 5z M15 8q4 4 0 8m3-11q7 7 0 14',
 rain:'M6 14a4 4 0 0 1-1-8 6.1 6.1 0 0 1 11 1 4 4 0 1 1 2 7M9 13l-2 5m7-5l-3 8m7-4-1 3',
 full:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6',
 eye:'M2 12Q12 -3 22 12Q12 27 2 12Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
function btn(area,k,t,fn,show=false){
 let b=document.createElement('button');b.innerHTML=icon(k)+(show?'<span>'+t+'</span>':'')
 b.title=t;b.setAttribute('aria-label',t);b.onclick=fn;$(area).append(b);return b
}
const shots=[
 ['overview','全景',[16.7,11.54,25.44],[.62,1.8,.45],34.8],
 ['pump','加油区',[-1.22,1.56,9.56],[-7.64,2.07,1.331],53],
 ['shop','店门口',[6.54,2.21,9.93],[3.25,1.98,.02],50],
 ['aisle','店内',[2.59,1.68,-1.03],[4.53,1.47,-5.43],69],
 ['roof','俯瞰',[-8.21,23.7,15.95],[0,.48,.14],46]
]
let mode=0,az=0,el=0,zoom=1,spin=false,motion=null,dir=V(),focus=V(),radius=1
const keys=shots.map(([k,t],i)=>btn('nav',k,t,()=>select(i),true))
function setSpin(val){spin=val;turn.setAttribute('aria-pressed',val)}
const turn=btn('footer','spin','自动环绕',()=>setSpin(!spin),true)
turn.className='auto'
function fitFov(){
 let a=camera.aspect,s=shots[mode][4]
 return Math.min(104,2*Math.atan(Math.tan(s*PI/360)*Math.max(1,(mode===3?.81:mode===0?1.53:1.57)/a))*180/PI)
}
function select(i,immediate=false){
 let [,,from,to]=shots[i]
 setSpin(false);mode=i;zoom=1
 keys.forEach((k,j)=>k.setAttribute('aria-current',i===j))
 let d=V(...from).sub(V(...to));radius=d.length()
 az=Math.atan2(d.x,d.z);el=Math.asin(d.y/radius)
 focus.set(...(i===3?from:to))
 motion=immediate?null:{at:performance.now(),pos:camera.position.clone(),q:camera.quaternion.clone(),fov:camera.fov,cut:i===3||camera.position.z<0}
 if(motion?.cut){canvas.animate([{opacity:1},{opacity:0,offset:.45},{opacity:0,offset:.5},{opacity:1}],{duration:640})}
}
let aCtx,gain,amb=false
function audio(on){
 if(on&&!aCtx){
 aCtx=new AudioContext();let f=aCtx.sampleRate,buf=aCtx.createBuffer(2,f*7,f)
 for(let i=0;i<2;i++){let a=buf.getChannelData(i),s=0,l=0
 for(let j=0;j<a.length;j++){let n=Math.random()-.5;s=s*.9+n*.1;l=.994*l+n*.006;a[j]=n*.114+s*.79+l*2.91}}
 let src=aCtx.createBufferSource();gain=aCtx.createGain();gain.gain.value=0
 src.buffer=buf;src.loop=true;src.connect(gain);gain.connect(aCtx.destination);src.start()
 }
 if(aCtx){aCtx.resume();gain.gain.setTargetAtTime(on?(wet.value?mode===3?.21:.69:.063):0,aCtx.currentTime,.24)}
}
const sound=btn('.tools','mute','环境音',()=>{amb=!amb;audio(amb);sound.innerHTML=icon(amb?'sound':'mute');sound.setAttribute('aria-pressed',amb)})
const weather=btn('.tools','rain','切换降雨',()=>{wet.value=1-wet.value;weather.setAttribute('aria-pressed',!!wet.value);audio(amb)})
weather.setAttribute('aria-pressed',true);sound.setAttribute('aria-pressed',false)
const hide=()=>document.body.classList.toggle('hide')
btn('.tools','eye','隐藏界面 · 轻触画面恢复',hide)
if(document.fullscreenEnabled)btn('.tools','full','全屏',()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen())
let quality=1
function resize(){
 let w=innerWidth,h=innerHeight,s=Math.min(devicePixelRatio,1.75,Math.sqrt(2250000/(w*h)))
 camera.aspect=w/h;w=Math.floor(w*s*quality);h=Math.floor(h*s*quality);res.value.set(w,h)
 gl.setSize(w,h,false);rt.setSize(w,h);mirror.setSize(Math.round(w*.68),Math.round(h*.68))
}
resize();window.addEventListener('resize',resize);select(0,true)
let pts=new Map(),moved=0
canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,e);setSpin(false);moved=0}
function scale(f){zoom=T.MathUtils.clamp(zoom*f,.32,1.43)}
canvas.onpointermove=e=>{
 if(!pts.has(e.pointerId))return
 let last=pts.get(e.pointerId),dx=e.clientX-last.clientX,dy=e.clientY-last.clientY
 moved+=Math.abs(dx)+Math.abs(dy)
 if(pts.size===2){
 let b=[...pts.values()].find(p=>p.pointerId!==e.pointerId),dist=t=>Math.hypot(t.clientX-b.clientX,t.clientY-b.clientY)
 scale(dist(last)/Math.max(dist(e),1))
 }else{
 let rate=Math.min(zoom,1)*Math.min(.009,4.3/innerWidth)
 az-=dx*rate;el=T.MathUtils.clamp(el+dy*rate,mode===3?-1.26:Math.asin((.46-focus.y)/radius),1.46)
 }
 pts.set(e.pointerId,e)
}
canvas.onpointerup=e=>{pts.delete(e.pointerId);if(moved<6&&document.body.classList.contains('hide'))hide()}
canvas.onpointercancel=e=>pts.delete(e.pointerId)
canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(e.deltaY*.001))},{passive:false}
canvas.ondblclick=()=>select(mode)
window.onkeydown=e=>{
 if(/^[1-5]$/.test(e.key))select(+e.key-1)
 if(e.key==='Escape')document.body.classList.remove('hide')
 if(e.key.toLowerCase()==='h')hide()
 if(e.key==='ArrowRight'||e.key==='ArrowLeft')select((mode+(e.key==='ArrowRight'?1:4))%5)
 if(e.key==='+'||e.key==='=')scale(.87)
 if(e.key==='-')scale(1.13)
}
const rig=new T.PerspectiveCamera()
let last=0,first=true,prevMode=0,reflectionKey='',slow=0
function tick(ms){
 const elapsed=ms-last;last=ms
 const dt=Math.min(.082,elapsed/1000);time.value+=dt
 if(elapsed>48&&!first&&!document.hidden&&quality>.74){slow++;if(slow>55){quality=.74;resize()}}else slow=Math.max(0,slow-1)
 if(prevMode!==mode){prevMode=mode;audio(amb)}
 if(spin)az+=dt*.145
 dir.set(Math.sin(az)*Math.cos(el),Math.sin(el),Math.cos(az)*Math.cos(el))
 rig.position.copy(focus)
 if(mode===3)rig.lookAt(focus.clone().sub(dir));else{rig.position.addScaledVector(dir,radius)
 if(mode===1||mode===2){
 let p=rig.position
 const curve=x=>T.MathUtils.smoothstep(x,0,1)
 const nearShop=curve((p.x+6.5)/3.2)*curve((9.4+3.1-p.x)/3.1)*curve((3.8-p.z)/3.05)
 const nearRoof=curve((-p.x-.62)/2.9)*curve((p.x+15)/3.)*curve((8.-p.z)/3.)*curve((p.z+5.8)/3.)
 const nearSign=curve((3.9-Math.hypot(p.x-11.28,p.z-1.82))/2.4)
 p.y=Math.max(p.y,6.61*nearShop,7.24*nearRoof,8.52*nearSign)
 }
 rig.lookAt(focus)}
 let fov=Math.min(115,fitFov()*zoom)
 if(motion){
 let t=Math.min(1,(ms-motion.at)/(motion.cut?640:975));t=Math.max(0,t)
 let k=motion.cut?+(t>=.465):t*t*(3-2*t)
 camera.position.lerpVectors(motion.pos,rig.position,k);camera.quaternion.slerpQuaternions(motion.q,rig.quaternion,k)
 camera.fov=T.MathUtils.lerp(motion.fov,fov,k)
 if(t===1)motion=null
 }else{
 camera.position.copy(rig.position);camera.quaternion.copy(rig.quaternion);camera.fov=first?fov:T.MathUtils.lerp(camera.fov,fov,1-Math.exp(-dt*15))
 }
 camera.updateProjectionMatrix()
 const key=[...camera.position.toArray(),...camera.quaternion.toArray(),camera.fov,res.value.x,res.value.y,wet.value].map(n=>n.toFixed(5)).join(',')
 if(key!==reflectionKey){
 reflectionKey=key
 ground.visible=rain.visible=false;world.scale.y=-1;gl.setRenderTarget(mirror);gl.render(scene,camera);world.scale.y=1;ground.visible=true
 }
 rain.visible=!!wet.value
 gl.setRenderTarget(rt);gl.render(scene,camera);gl.setRenderTarget(null);gl.render(post,ortho)
 if(first){$('#load').style.opacity=0;first=false}
 requestAnimationFrame(tick)
}
requestAnimationFrame(tick)







