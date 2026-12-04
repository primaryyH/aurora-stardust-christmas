import * as T from '../vendor/build/three.module.min.js';
export {T};
export const TAU=Math.PI*2, V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
export function random(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
export const smooth=(a,b,x)=>{let p=Math.max(0,Math.min(1,(x-a)/(b-a)));return p*p*(3-2*p);};
export function geom(attributes,indices){
 const g=new T.BufferGeometry();
 for(const [name,[array,size]] of Object.entries(attributes))g.setAttribute(name,new T.Float32BufferAttribute(array,size));
 if(indices)g.setIndex(indices);return g;
}
export function mesh(parent,geometry,material,x=0,y=0,z=0){
 const m=new T.Mesh(geometry,material);m.position.set(x,y,z);parent.add(m);return m;
}
export function palette(cfg,t){
 const tt=(t-14)*cfg.colorSpeed+14, i=cfg.colorStops.findIndex(s=>s>tt);
 if(i<0)return new T.Color(cfg.colors.at(-1));if(!i)return new T.Color(cfg.colors[0]);
 const phase=(tt-cfg.colorStops[i-1])/(cfg.colorStops[i]-cfg.colorStops[i-1]);
 return new T.Color(cfg.colors[i-1]).lerp(new T.Color(cfg.colors[i]),smooth(.12,.84,phase));
}
