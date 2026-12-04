import {T} from './common.js';

// Integrate several folded emitting sheets from back to front. Angular sky
// coordinates keep the curtains distant as the camera follows the growing tree.
export function aurora(scene, config){
 const a=config.aurora;
 const u={time:{value:0},gain:{value:a.brightness},skyBase:{value:new T.Color(config.background)},pose:{value:new T.Vector2()}};
 a.colors.forEach((s,i)=>u['color'+i]={value:new T.Color(s)});
 const material=new T.ShaderMaterial({uniforms:u,depthTest:false,depthWrite:false,
 vertexShader:`varying vec2 uvSky;void main(){uvSky=uv;gl_Position=vec4(position.xy, .99999,1.);}`,
 fragmentShader:`
 varying vec2 uvSky;uniform float time,gain;uniform vec3 color0,color1,color2,skyBase;uniform vec2 pose;
 float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
 float noise2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float veil(float x,float y,float d,float t,float phase,out float v){
  float k=x*4.65+t*.075+phase;
  float base=.63+.122*sin(k+1.18)+.058*sin(k*2.35-1.2+t*.11)+.036*cos(k*4.4+t*.18);
  base+=d*(.074+.139*cos(k*2.9-t*.13))+.025*d*d;
  v=y-base;
  float s=x+.038*sin(k*2.+d*3.+t*.13)+v*(.052+.119*cos(k));
  float str=noise2(vec2(s*128.+d*.54,t*.19+phase));
  float fine=noise2(vec2(s*374.+d*.97,t*.12));
  float foot=smoothstep(-.014,.004,v)*exp(-max(v,0.)*(15.+8.*str));
  float ray=smoothstep(-.007,.033,v)*exp(-max(v,0.)*(4.1+3.*str));
  return (foot*(.24+.51*str)+ray*(.04+1.05*str*str*str+.36*fine*fine))*(.38+.64*noise2(vec2(k*1.31+d*.2,t*.13+phase)));
 }
 void main(){
  vec2 p=uvSky+pose;float t=time;
  vec3 rgb=skyBase*.59+vec3(.0018,.004,.010)*smoothstep(.14,.80,p.y);
  rgb+=vec3(.003,.010,.019)*exp(-pow((p.y-.49)*3.8,2.));
  for(int j=0;j<2;j++){
   float layer=float(j);float x=p.x+layer*.30,y=p.y-layer*.185;
   vec3 emission=vec3(0.);
   for(int i=0;i<9;i++){
    float d=(float(i)/8.-.5),v;float e=veil(x,y,d,t,layer*2.83,v);
    vec3 green=mix(color0,color1,.24+.21*sin(x*7.+d*.85+t*.12));
    vec3 rgbBand=mix(green,color2,clamp(.07+layer*.63+v*2.35+.20*sin(x*8.+2.),0.,.94));
    emission+=rgbBand*e;
   }
   rgb+=emission*mix(.075,.041,layer)*gain;
  }
  vec2 sp=p*vec2(470.,264.);vec2 id=floor(sp);float key=hash(id+16.);
  vec2 q=fract(sp)-(.18+.64*vec2(hash(id+.7),hash(id+5.7)));
  float st=exp(-dot(q,q)*mix(18.,52.,key))*step(.988,key);
  rgb+=mix(vec3(.51,.70,.98),vec3(1.,.82,.62),hash(id+81.))*st*(.19+.67*hash(id+71.))*smoothstep(.15,.67,p.y);
  gl_FragColor=vec4(rgb,1.);}`});
 const screen=new T.Mesh(new T.PlaneGeometry(2,2),material);screen.frustumCulled=false;screen.renderOrder=-1000;scene.add(screen);
 return {update(t,camera,target){u.time.value=t*a.speed;
   u.pose.value.set(Math.atan2(target.x-camera.position.x,camera.position.z-target.z)*.31,(target.y-camera.position.y)/camera.position.distanceTo(target)*.62);}};
}
