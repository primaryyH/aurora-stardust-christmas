import {T,V,TAU,geom,mesh,random} from './common.js';
const vertHeader=`uniform float time,pixels,front,rise,turns,width,speed,H,R;uniform vec3 tone;attribute vec4 seed;varying vec3 tint;varying float alpha,flare;
void emitPoint(vec3 p,float size){vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(size*pixels*projectionMatrix[1][1]/max(.1,-mv.z),1.2,170.);}`;
const frag=`uniform float time;varying vec3 tint;varying float alpha,flare;
void main(){vec2 q=gl_PointCoord*2.-1.;float rr=dot(q,q);if(rr>1.||alpha<.001)discard;
float center=exp(-rr*25.),halo=exp(-rr*5.2),spark=pow(max(0.,1.-abs(q.x*q.y)*180.),4.)*pow(max(0.,1.-sqrt(rr)),1.8)*flare;
gl_FragColor=vec4(mix(tint,vec3(1.),center*mix(.60,.26,smoothstep(14.,15.4,time)*(1.-smoothstep(22.,23.6,time))))*(halo+center*1.7+spark*.72),alpha);}`;
export function magic(root,scene,tree,c,height,preview){
 const r=random(c.seed+87),H=c.tree.height,R=c.tree.radius;
 const u={time:{value:0},pixels:{value:height},front:{value:0},rise:{value:0},turns:{value:c.ribbon.turns},speed:{value:c.ribbon.speed},width:{value:c.ribbon.width},H:{value:H},R:{value:R},tone:{value:new T.Color()}};
 function cloud(parent,count,shader,placement){
  const p=[],s=[];for(let i=0;i<count;i++){const v=placement?placement(i):V();p.push(v.x,v.y,v.z);s.push(r(),r(),r(),r());}
  const g=geom({position:[p,3],seed:[s,4]});
  const m=new T.ShaderMaterial({uniforms:u,vertexShader:vertHeader+shader,fragmentShader:frag,transparent:true,depthWrite:false,blending:T.AdditiveBlending});
  const obj=new T.Points(g,m);obj.frustumCulled=false;obj.renderOrder=5;parent.add(obj);
 }
 const N=preview?Math.min(c.preview.particleCount,c.particleCount):c.particleCount;
 cloud(root,N,`void main(){float h=fract(seed.x+time*.025*speed),tail=smoothstep(h-.022,h+.01,rise);
 float a=h*turns*6.283+time*speed+.28*sin(h*16.+time*.29);
 float scatter=width*(.35+1.85*pow(seed.y,3.))*(.65+.35*sin(h*25.+time));
 float rad=R*pow(max(.002,1.-h),.84)*1.15+.23+(seed.z-.5)*scatter*2.;
 vec3 p=vec3(cos(a)*rad,.12+h*H+(seed.w-.5)*scatter*2.,sin(a)*rad);
 float comet=pow(max(0.,cos(a*2.9-time*2.1+seed.x*.55)),14.);
 tint=mix(tone,vec3(1.,.91,.70),seed.w*mix(.32,.10,smoothstep(14.,15.4,time)*(1.-smoothstep(22.,23.6,time))));alpha=tail*(.16+.49*seed.z+.28*comet)*smoothstep(1.8,2.5,time);
 flare=step(.985,seed.y);emitPoint(p,.012+.024*seed.z*seed.z+.032*comet);}`);
 // A fine inner filament shares the dust path and thins into discrete flecks.
 const lineP=[],lineU=[];
 for(let i=0;i<=820;i++){lineP.push(0,0,0);lineU.push(i/820);}
 const filament=new T.Line(geom({position:[lineP,3],pathU:[lineU,1]}),new T.ShaderMaterial({
 uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`uniform float H,R,turns,time,speed;attribute float pathU;varying float h;
 void main(){h=pathU;float a=h*turns*6.283+time*speed+.28*sin(h*16.+time*.29);
 float rad=R*pow(max(.002,1.-h),.84)*1.15+.23;
 vec3 p=vec3(cos(a)*rad,.12+h*H,sin(a)*rad);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`uniform vec3 tone;uniform float time,rise;varying float h;
 void main(){float flow=.5+.5*sin(h*53.-time*1.35);float alpha=smoothstep(h-.015,h+.012,rise)*smoothstep(1.9,2.65,time)*(.08+.64*flow*flow);
 gl_FragColor=vec4(tone*2.1,alpha);}`}));
 filament.frustumCulled=false;root.add(filament);
 cloud(root,Math.floor(N*.45),`void main(){vec3 p=position;float h=p.y/H;
 float phase=clamp((front-h+.085)/.13,0.,1.);float settle=smoothstep(.0,1.,phase);float orbit=(1.-settle)*(2.+seed.x*3.);
 p.xz=mat2(cos(orbit),-sin(orbit),sin(orbit),cos(orbit))*p.xz*(1.+(1.-settle)*.53);
 p.y+=(1.-settle)*(.1+seed.z*.47);
 alpha=smoothstep(-.082,.01,front-h)*(.23+.36*pow(.5+.5*sin(time*(.67+seed.x)+seed.w*27.),3.)+.48*(1.-settle));
 tint=mix(tone,vec3(.68,.86,1.),(1.-settle)*.52);flare=step(.975,seed.w);
 emitPoint(p,.015+.031*seed.y*seed.y+.017*(1.-settle));}`,()=>tree.dust[Math.floor(r()*tree.dust.length)]);
 // Two sweeps of bulbs sag between supports in the same local coordinates as the boughs.
 const chain=[],cb=[];const turns=5.7;
 function wire(u){const a=u*turns*TAU+.8,h=.44+(H-.61)*u-.085*Math.abs(Math.sin(a*2.4)),rad=R*(1-u*.96)**.85*(.965+.031*Math.cos(a*2.4));return V(rad*Math.cos(a),h,rad*Math.sin(a));}
 for(let i=0;i<800;i++){const p=wire(i/799);chain.push(p.x,p.y,p.z);cb.push(i/799);}
 const line=new T.Line(geom({position:[chain,3],at:[cb,1]}),new T.ShaderMaterial({uniforms:u,vertexShader:`attribute float at;varying float h;void main(){h=at;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`uniform float time;varying float h;void main(){if(time<9.2+h*2.4)discard;gl_FragColor=vec4(.15,.105,.04,1.);}`}));
 root.add(line);
 cloud(root,300,`void main(){float h=position.y/H,lit=smoothstep(9.14+h*2.52,9.45+h*2.52,time);
 float sweep=.5+.5*cos(h*6.1+atan(position.z,position.x)*.7-time*1.18);
 tint=mix(tone,vec3(1.,.77,.46),(.07+.23*sweep)*(1.-.67*smoothstep(14.,15.4,time)*(1.-smoothstep(22.,23.6,time))));alpha=lit*(.83+.15*sin(seed.w*62.+time*1.3));flare=step(.74,seed.y)*.75;
 emitPoint(position,.052+.036*seed.z+.036*flare);}`,i=>wire(i/299));
 // Infall streams carry grains down curved paths. Shared stream phases and
 // short spatial tails let the eye follow their motion into the five lobes.
 cloud(scene,Math.floor(N*.85),`void main(){
 float lane=floor(seed.x*7.),head=fract(seed.y*.97+time*(.12+.011*lane));
 float v=1.-head,phase=lane*2.39996+v*(2.55+.22*sin(lane))+time*.083;
 float opening=1.-smoothstep(1.35,3.8,time),rad=(.10+pow(v,1.32)*(2.36+opening*.76))*(.39+.46*opening);
 float width=(.018+.088*v)*(.42+.58*seed.w);float seedZ=seed.z-.5;
 float y=.77+rise*(H-.37)+rad*(.20*sin(phase+lane*.28)+.14*cos(lane))-.17*v+seedZ*width;
 vec3 p=vec3(rad*cos(phase)+seedZ*width,y,rad*sin(phase)*.69+(seed.w-.5)*width);
 float knot=pow(max(0.,cos(head*19.-time*2.4+lane)),8.);
 alpha=(.10+.35*knot+.18*seed.z)*(1.-smoothstep(1.45,3.3,time)*.66)*(1.-smoothstep(7.8,9.25,time))*smoothstep(0.,.09,v);
 tint=mix(vec3(.36,.73,1.),vec3(1.,.62,.26),.22+.69*head);flare=step(.98,seed.z);
 emitPoint(p,.003+.010*seed.w+.012*flare+.004*knot);}`);
 cloud(scene,Math.round(c.snowflakes*(preview?.72:1)),`void main(){vec3 p=position;
 p.y=mod(position.y-time*(.19+.38*seed.z),13.)-.1;p.x+=sin(time*.36+seed.z*37.+p.y*.5)*.29+time*.052;
 p.z+=.16*sin(time*.3+seed.w*32.);tint=vec3(.74,.86,1.);alpha=.21+.38*seed.y;flare=0.;emitPoint(p,.013+.035*seed.w*seed.w);}`,()=>V((r()-.5)*34,r()*13,10-r()*33));
 const flareMat=new T.ShaderMaterial({uniforms:{burst:{value:0},glow:{value:0}},transparent:true,depthWrite:false,blending:T.AdditiveBlending,
 vertexShader:`varying vec2 q;uniform float burst;void main(){q=position.xy;vec4 p=modelViewMatrix*vec4(0,0,0,1);p.xy+=q*(1.+burst*.75);gl_Position=projectionMatrix*p;}`,
 fragmentShader:`varying vec2 q;uniform float burst,glow;void main(){float d=length(q);float a=atan(q.y,q.x);
 float ray=pow(abs(cos(a*3.+.43)),160.)*exp(-d*(23.-burst*12.));
 float glint=exp(-abs(q.y+.09*q.x)*420.)*exp(-abs(q.x)*6.5);
 float halo=exp(-d*15.5),core=exp(-d*74.);
 vec3 rgb=vec3(1.,.61,.29)*(halo*.22+ray*.39)+vec3(.66,.85,1.)*glint*(.17+.28*burst)+vec3(1.,.95,.78)*core*2.3;
 gl_FragColor=vec4(rgb*(1.+burst*1.8)*smoothstep(1.,.68,d),glow);}`});
 const halo=mesh(scene,new T.PlaneGeometry(2,2),flareMat);halo.renderOrder=8;
 return {u,halo,flareMat};
}
