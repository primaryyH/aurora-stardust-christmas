import {T,V,smooth,palette} from './common.js';
import {makeFir} from './tree.js';
import {aurora} from './aurora.js';
import {stellarCore} from './star.js';
import {decorations} from './decor.js';
import {environment} from './landscape.js';
import {groundDust} from './ground-dust.js';
import {magic} from './magic.js';
import {makeFireworks} from './fireworks.js';
import {lettering} from './lettering.js';
import {createPost} from './post.js';
function cameraPath(keys,t){
 let i=keys.findIndex(k=>k[0]>t)-1;if(t>=keys.at(-1)[0])return keys.at(-1).slice(1);i=Math.max(i,0);
 const a=keys[i],b=keys[i+1],lo=keys[Math.max(0,i-1)],hi=keys[Math.min(keys.length-1,i+2)],dt=b[0]-a[0],u=(t-a[0])/dt;
 return a.slice(1).map((p,j)=>{const k=j+1,m0=(b[k]-lo[k])/(b[0]-lo[0])*dt,m1=(hi[k]-p)/(hi[0]-a[0])*dt;
  return (2*u**3-3*u*u+1)*p+(u**3-2*u*u+u)*m0+(-2*u**3+3*u*u)*b[k]+(u**3-u*u)*m1;});
}
export async function createFilm(canvas,c,source,{width,height,preview=false}){
 const renderer=new T.WebGLRenderer({canvas,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});renderer.setSize(width,height,false);
 renderer.autoClear=true;renderer.setClearColor(0x101f32);renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene(),root=new T.Group();scene.add(root);scene.fog=new T.FogExp2(c.background,.004);
 const sky=aurora(scene,c),land=environment(scene,c),tree=makeFir(root,c,height,preview);
 const floorDust=groundDust(scene,c,height,preview);
 const decor=decorations(root,tree.tips,c,height,preview),stellar=stellarCore(scene,c,height,preview),star=stellar.g;
 const fx=magic(root,scene,tree,c,height,preview),fire=makeFireworks(T,scene,c),label=await lettering(c,source);
 const camera=new T.PerspectiveCamera(34,width/height,.06,165),mirror=camera.clone(),rt=new T.WebGLRenderTarget(preview?384:640,preview?216:360,{type:T.HalfFloatType});
 land.u.reflectMap.value=rt.texture;
 const post=createPost(T,renderer,width,height);
 return {renderer,draw(seconds){
  const t=seconds*25/c.duration,col=palette(c,t),H=c.tree.height;
  const rise=smooth(1.85,8.85,(t-1.85)*c.tree.starRiseSpeed+1.85);
  const front=-.13+(1.26)*smooth(1.94,9.18,(t-1.94)*c.tree.growthSpeed+1.94);
  const turn=Math.max(0,t-13.2);root.rotation.y=c.tree.rotationSpeed*(turn-1.55*(1-Math.exp(-turn/1.55)));
  const light=smooth(9.2,12.2,t);tree.uniforms.front.value=front;tree.uniforms.sweep.value.copy(col);tree.uniforms.strength.value=light;
  tree.uniforms.time.value=t;
  const pulse=Math.exp(-((t-12.48)**2)/.20);
  star.position.set(.03*Math.sin(t*1.1)*(1-rise),.77+(H-.37)*rise,0);
  star.rotation.set(.13*Math.sin(t*.72)*(1-rise),.44*Math.sin(.76*t-.34)*(1-rise)+.14*Math.sin(t*.45),.15*Math.exp(-t*.47)*Math.sin(t*1.7-.8));
  star.scale.setScalar(1.-.26*rise);
  stellar.u.time.value=t;stellar.u.intro.value=t;stellar.u.pulse.value=pulse;
  fx.halo.position.copy(star.position);fx.halo.position.z+=.10;
  fx.flareMat.uniforms.burst.value=pulse;fx.flareMat.uniforms.glow.value=.12+.86*smooth(.35,1.68,t);
  fx.u.time.value=t;fx.u.front.value=front;fx.u.rise.value=rise;fx.u.tone.value.copy(col);decor.time.value=t;decor.tint.value.copy(col);
  land.u.clock.value=t;land.u.lightTint.value.copy(col);land.u.power.value=smooth(1.9,8.9,t);

  const [x,y,z,tx,ty,tz]=cameraPath(c.camera,t);camera.position.set(x,y,z);camera.lookAt(tx,ty,tz);camera.updateMatrixWorld();sky.update(t,camera,V(tx,ty,tz));
  mirror.position.set(x,-y-.15,z);mirror.up.set(0,-1,0);mirror.lookAt(tx,-ty-.15,tz);mirror.updateMatrixWorld();
  land.u.refMatrix.value.multiplyMatrices(mirror.projectionMatrix,mirror.matrixWorldInverse);
  land.ground.visible=false;floorDust.obj.visible=false;
  for(const u of [stellar.u,tree.uniforms,decor,fx.u])u.pixels.value=rt.height;
  fire(t,col,rt.height);renderer.setRenderTarget(rt);renderer.render(scene,mirror);
  for(const u of [stellar.u,tree.uniforms,decor,fx.u])u.pixels.value=height;
  land.ground.visible=true;floorDust.update(t,col);
  fire(t,col,height);label.update(t);post(scene,camera,label,{focus:camera.position.distanceTo(star.position),macro:.30*(1-rise)});
 }};
}
