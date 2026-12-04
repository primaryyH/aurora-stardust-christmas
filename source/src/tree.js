import {T,V,TAU,geom,random} from './common.js';

export function makeFir(root,cfg,height,preview){
 const c=cfg.tree,H=c.height,R=c.radius,r=random(cfg.seed),p=[],traits=[],births=[],tips=[],dust=[];
 const density=c.needleDensity*(preview?cfg.preview.needleDensity:1);
 function grain(v,birth,anchor,material,light){
  p.push(v.x,v.y,v.z);births.push(birth,anchor);traits.push(material,light,r(),r());
 }
 for(let i=0;i<Math.ceil(3900*density);i++){
  const h=r(),a=r()*TAU,width=.081*(1-h)+.01;
  grain(V(Math.cos(a)*width,h*H,Math.sin(a)*width),h*.89,h*H,.03,.2+.5*r());
 }
 function fan(a,b,thickness,birth,anchor,frost){
  const axis=b.clone().sub(a),length=axis.length(),dir=axis.clone().normalize(),side=V(-dir.z,0,dir.x).normalize();
  const n=Math.max(8,Math.round(length*78*density));
  for(let k=0;k<n;k++){
   const u=(k+r())/n,angle=k*2.39996+r()*.48,spread=thickness*(.52+.6*r())*(1-.52*u);
   const at=a.clone().addScaledVector(axis,u);at.y+=.024*Math.sin(Math.PI*u);
   const needle=dir.clone().multiplyScalar(spread*(.66+.46*r())).addScaledVector(side,spread*Math.sin(angle));needle.y+=spread*(.31+.72*Math.cos(angle));
   const snowy=frost&&Math.cos(angle)>.03&&u>.18;
   for(let j=0;j<3;j++){
    const s=(j+r())/3,pt=at.clone().addScaledVector(needle,s);
    grain(pt,birth+.083*u+.018*s,anchor,snowy?.76+.12*r():.17+.42*r(),.24+.48*s+.28*r());
   }
  }
 }
 for(let l=0;l<c.layers;l++){
  const lev=l/(c.layers-1),h=.36+lev*(H-.49),phase=l*2.39996+r()*.55;
  const count=Math.max(4,Math.round(c.branchesPerLayer*(1-.52*lev)));
  for(let j=0;j<count;j++){
   const a=phase+(j+(r()-.5)*.49)*TAU/count,base=h+(r()-.5)*.21;
   const len=R*Math.pow(1-lev*.976,.85)*(.79+.30*r()),f=V(Math.cos(a),0,Math.sin(a)),cross=V(-f.z,0,f.x);
   const bend=(r()-.5)*len*.32,birth=.87*base/H;
   const at=u=>V(0,base,0).addScaledVector(f,len*u).addScaledVector(cross,bend*u*u).add(V(0,(-.18*Math.sin(Math.PI*u)+(.16+.09*len)*u*u)*Math.min(1,len),0));
   const stations=Math.max(6,Math.floor(5+len*5.0));
   for(let k=1;k<=stations;k++)for(const sign of [-1,1]){
    const u=(k-.5+r()*.25)/stations,start=at(u),s=(.14+.31*len)*(1-.56*u)*(.79+.39*r());
    const end=start.clone().addScaledVector(f,s*(.47+.27*u)).addScaledVector(cross,s*sign*(.84-.38*u));end.y+=s*(.15+.28*r());
    const snow=k>stations*.32&&r()<c.snowCoverage*.57;
    fan(start,end,.107+.059*len,birth+.085*u,base,snow);
    for(const v of [.35,.65]){
     const o=start.clone().lerp(end,v),tip=o.clone().addScaledVector(f,s*(.43+.13*r())).addScaledVector(cross,s*sign*.13);
     tip.y+=s*(.14+r()*.21);fan(o,tip,.073+.033*len,birth+.085*u+.014*v,base,snow&&r()<.72);
    }
    if(r()<.27)dust.push(end);
   }
   const end=at(1);tips.push({p:end,a,level:lev});
   for(let k=0;k<Math.ceil(len*35);k++){let u=r();grain(at(u),birth+.085*u,base,.06,.33+.52*u);}
  }
 }
 const uniforms={front:{value:0},sweep:{value:new T.Color()},strength:{value:0},time:{value:0},pixels:{value:height}};
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:true,
 vertexShader:`attribute vec4 grainData;attribute vec2 bud;uniform float front,strength,time,pixels;uniform vec3 sweep;
 varying vec3 ink;varying float alpha;void main(){
 float g=smoothstep(bud.x-.030,bud.x+.083,front),travel=1.-g;
 vec3 p=position;p.xz*=g;p.y=mix(bud.y,position.y,g);
 float orbit=travel*(1.02+grainData.z*.53);p.xz=mat2(cos(orbit),-sin(orbit),sin(orbit),cos(orbit))*p.xz;
 p.y+=sin(3.1416*g)*grainData.z*.15;vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 vec3 pine=mix(vec3(.008,.090,.067),vec3(.092,.50,.32),smoothstep(.17,.61,grainData.x));
 vec3 frost=mix(vec3(.26,.55,.69),vec3(.78,.91,.87),grainData.y);
 vec3 base=grainData.x>.72?frost:(grainData.x<.10?vec3(.31,.22,.12):pine);
 float frontLight=.57+.42*max(0.,normalize(mat3(modelViewMatrix)*vec3(position.x,.25,position.z)).z);
 float glitter=pow(max(0.,sin(time*(.68+grainData.z*.87)+grainData.w*38.)),8.)*step(.89,grainData.z);
 ink=base*(.36+.94*grainData.y)*frontLight*(1.+glitter*1.35);
 float radial=length(position.xz);float shadow=mix(.43,1.,smoothstep(.28,1.8-position.y*.18,radial));ink*=shadow;
 ink+=sweep*(.045+.31*glitter)*strength*(.35+.65*grainData.w);
 // The display light catches frost and exposed needles as the tree turns.
 float lit=smoothstep(13.9,15.35,time)*(1.-smoothstep(21.65,23.65,time));
 float facing=.5+.5*cos(atan(position.z,position.x)+.63*position.y-time*.68);
 float coating=(grainData.x>.72?.92:.42+.34*grainData.w)*(.79+.21*facing);
 float detail=dot(ink,vec3(.23,.65,.12));
 vec3 reflected=sweep*(.12+detail*1.81+.30*glitter)*(.73+.40*grainData.y);
 ink=mix(ink,reflected,lit*coating);
 ink=mix(vec3(1.,.68,.32),ink,smoothstep(.0,.90,g));
 alpha=g*(.69+.28*grainData.y);float size=.0055+.011*pow(grainData.z,2.)+.006*glitter;
 gl_PointSize=clamp(size*pixels*projectionMatrix[1][1]/max(.3,-mv.z),1.1,40.);}`,
 fragmentShader:`varying vec3 ink;varying float alpha;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
 if(d>.91||alpha<.025)discard;float a=(1.-smoothstep(.17,.94,d))*alpha;
 if(a<.10)discard;gl_FragColor=vec4(ink*(.76+.38*exp(-5.*d)),a);}`});
 const obj=new T.Points(geom({position:[p,3],grainData:[traits,4],bud:[births,2]}),m);
 obj.frustumCulled=false;obj.renderOrder=1;root.add(obj);return {tips,dust,uniforms};
}
