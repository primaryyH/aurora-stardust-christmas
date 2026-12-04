import {T,TAU,geom,random} from './common.js';

// Every grain has a permanent ring, azimuth and offset. Each ring travels
// from the root to its own radius, leaving a diffuse bed between the crests.
export function groundDust(scene,c,height,preview){
 const cfg=c.groundDust,rand=random(c.seed+771),pos=[],seeds=[],grains=[];
 const count=Math.round(cfg.count*(preview?.60:1));
 for(let i=0;i<count;i++){
  const band=i%4,angle=rand()*TAU,scattered=rand()<.45;
  const offset=scattered?(rand()+rand()-1.)*1.76:(rand()+rand()+rand()-1.5)*(.055+.155*rand());
  pos.push(Math.cos(angle),0,Math.sin(angle));
  seeds.push(angle,band,offset,rand());
  grains.push(rand(),rand(),rand(),scattered?1:0);
 }
 const uniforms={elapsed:{value:0},clock:{value:0},resolution:{value:height},
  radius:{value:cfg.radius},tint:{value:new T.Color()},intensity:{value:cfg.intensity}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
  vertexShader:`attribute vec4 seed,grain;
  uniform float elapsed,clock,resolution,radius,intensity;uniform vec3 tint;
  varying vec3 colorGrain;varying float luminosity;
  void main(){
   float a=seed.x,band=seed.y;
   // The leading ring opens first; slower ripples settle inside it.
   float age=elapsed-band*.45-.12*seed.w;
   float reach=1.-exp(-max(0.,age)*(.52+.04*band));
   float turn=.17*(1.-reach)+.023*sin(clock*.24+a*3.+band);
   float theta=a+turn;
   float folds=.035*sin(3.*theta+band*.34+clock*.12)+.014*sin(theta*7.-band*.42-clock*.18);
   float r=max(.01,(radius*(1.-band*.204)*(1.+folds)+seed.z)*reach);
   float ridge=1.-grain.w,tip=.5+.5*cos(theta*5.+band*1.8+clock*.57);
   float y=-.047+reach*(.018+.034*grain.z+.042*tip*ridge+.038*sin(3.*theta+band+clock*.28));
   vec3 p=vec3(cos(theta)*r,y,sin(theta)*r);
   vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
   float bright=.5+.5*sin(grain.y*38.+clock*(.63+grain.z*.63));
   float crest=.38+.62*pow(.5+.5*sin(theta*6.+band*.72+clock*.49),2.);
   float flicker=pow(bright,7.)*smoothstep(.83,1.,grain.x);
   float lit=smoothstep(.015,.55,age)*(.23+.77*reach)*intensity;
   luminosity=lit*(.43+.60*ridge)*(.46+.52*grain.z+.54*flicker)*crest;
   vec3 ice=mix(vec3(.46,.62,1.),vec3(.89,.76,1.),.5+.5*sin(theta*2.3+.6*band));
   colorGrain=mix(ice,tint,.11+.08*tip)*(.85+.76*grain.x);
   float size=(.006+.0125*grain.x*grain.x+.017*flicker)*(1.+.11*ridge);
   gl_PointSize=clamp(size*resolution*projectionMatrix[1][1]/max(.4,-mv.z),1.05,36.);
  }`,
  fragmentShader:`varying vec3 colorGrain;varying float luminosity;
  void main(){vec2 q=gl_PointCoord*2.-1.;float rr=dot(q,q);if(rr>1.||luminosity<.002)discard;
  float core=exp(-9.*rr);gl_FragColor=vec4(colorGrain*(.85+.68*core),luminosity*exp(-3.7*rr));}`});
 const obj=new T.Points(geom({position:[pos,3],seed:[seeds,4],grain:[grains,4]}),material);
 obj.frustumCulled=false;obj.renderOrder=3;scene.add(obj);
 return {obj,update(t,tint){uniforms.elapsed.value=(t-1.94)*c.tree.growthSpeed;
  uniforms.clock.value=t;uniforms.tint.value.copy(tint);obj.visible=t>=1.94;}};
}
