import {T,V,TAU,geom,random} from './common.js';

// Five pointed lobes are woven from individual beads. Their meridians enclose
// a small volume, sharing a front and back pole without filling the facets.
export function stellarCore(scene,c,height,preview){
 const r=random(c.seed+14011),p=[],seed=[],style=[];
 const count=Math.round(c.starParticles*(preview?.74:1)),R=.57;
 for(let i=0;i<count;i++){
  const lobe=i%5,phi=Math.PI/2+lobe*TAU/5,channel=r(),u=r(),thread=Math.floor(r()*7),w=thread/6;
  let x,y,z,kind;
  if(channel<.56){
   const sign=r()<.5?-1:1;
   // Two families of interlacing ribbons run from an inner rim into the tip.
   const along=.105+.895*u;
   const envelope=Math.pow(Math.sin(Math.PI*u),.88);
   const off=sign*((1-u)*.10+envelope*(.10+.31*w)*(1.-u*.65))*R*.60;
   x=along*R; y=off; z=envelope*(.15*Math.cos(w*Math.PI+u*1.4))+(1-u)*.038;
   kind=thread===0||thread===6?.94:.40;
  }else if(channel<.935){
   const inner=phi+TAU/10,ux=Math.cos(phi),uy=Math.sin(phi);
   const v=V(ux*R,uy*R,0).lerp(V(Math.cos(inner)*R*.40,Math.sin(inner)*R*.40,.042),u);
   if(r()<.5){const localX=v.x*ux+v.y*uy,localY=-v.x*uy+v.y*ux;x=localX;y=-localY;}else{x=v.x*ux+v.y*uy;y=-v.x*uy+v.y*ux;}
   z=.04*Math.sin(Math.PI*u);const scale=thread%3===0?.88:1.;x*=scale;y*=scale;kind=1;
  }else if(channel<.965){
   const a=TAU*r(),rad=.104*Math.sqrt(r());x=rad*Math.cos(a);y=rad*Math.sin(a);z=(r()-.5)*.13;kind=.48;
  }else{
   x=R*(.12+.88*u);y=(r()-.5)*.18*(1-u);z=(r()-.5)*.22*(1-u);kind=.23;
  }
  const jitter=.0018+.0045*(1-kind);
  p.push(x*Math.cos(phi)-y*Math.sin(phi)+(r()-.5)*jitter,x*Math.sin(phi)+y*Math.cos(phi)+(r()-.5)*jitter,z+(r()-.5)*jitter);
  seed.push(r(),r(),r(),r());style.push(kind,lobe/5);
 }
 const u={time:{value:0},pixels:{value:height},pulse:{value:0},intro:{value:0}};
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`attribute vec4 grains;attribute vec2 filament;uniform float time,pixels,pulse,intro;varying vec3 ink;varying float power;
 void main(){float k=smoothstep(-.30+grains.w*.52+filament.y*.21,1.23+grains.z*.32,intro);
 float free=1.-k,angle=filament.y*6.283+position.y*2.+free*(2.8+grains.y*2.4)+time*.22;
 vec3 p=position;float drift=free*(.65+.9*grains.z);
 p+=vec3(cos(angle)*drift,(grains.w-.52)*drift*.77+sin(angle)*drift*.42,sin(angle)*drift*.83);
 float flash=.5+.5*sin(time*(1.3+grains.y)+grains.w*36.);
 float flow=pow(max(0.,cos(length(position)*17.-time*2.4+filament.y*4.)),6.);
 float light=.31+.34*filament.x+.25*flash+.23*flow;
 ink=mix(vec3(.25,.67,1.),mix(vec3(1.,.55,.21),vec3(1.,.92,.70),grains.x*.85),k);
 ink=mix(ink,vec3(.62,.93,1.),step(.84,grains.z)*.69);
 power=(.14+.67*k)*light*(1.+pulse*.58);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 float s=(.0029+.0053*grains.x*grains.x+.009*step(.982,grains.x))*(1.+flow*.26);
 gl_PointSize=clamp(s*pixels*projectionMatrix[1][1]/max(.35,-mv.z),1.,42.);}`,
 fragmentShader:`varying vec3 ink;varying float power;
 void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);if(d>1.)discard;gl_FragColor=vec4(ink*(.78+1.15*exp(-9.*d)),power*exp(-3.8*d));}`});
 const g=new T.Group();g.add(new T.Points(geom({position:[p,3],grains:[seed,4],filament:[style,2]}),m));g.children[0].frustumCulled=false;scene.add(g);return {g,u};
}
