import {T,mesh} from './common.js';
export function environment(scene,c){
 scene.background=new T.Color(c.background);
 const u={clock:{value:0},lightTint:{value:new T.Color()},power:{value:0},reflectMap:{value:null},refMatrix:{value:new T.Matrix4()}};
 const ground=mesh(scene,new T.PlaneGeometry(100,100).rotateX(-Math.PI/2),new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
 vertexShader:`varying vec2 world;varying vec4 coord;uniform mat4 refMatrix;void main(){vec3 p=position-vec3(0.,.075,0.);world=p.xz;coord=refMatrix*vec4(p,1.);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}`,
 fragmentShader:`varying vec2 world;varying vec4 coord;uniform sampler2D reflectMap;uniform vec3 lightTint;uniform float clock,power;
 float hash(vec2 i){return fract(sin(dot(i,vec2(24.41,13.14)))*4328.41);}
 void main(){float rad=length(world);float a=atan(world.y,world.x);
 vec2 uv=coord.xy/coord.w*.5+.5;vec2 q=world*vec2(9.,27.);
 float wav=sin(q.y+.52*sin(q.x))*.4+sin(q.y*2.31+q.x*.45)*.21;
 uv+=vec2(.0018*sin(q.x+.3*q.y),.003*wav);
 vec3 ref=texture2D(reflectMap,clamp(uv,.001,.999)).rgb;
 vec3 base=vec3(.0021,.0045,.0125)+lightTint*.022*exp(-rad*rad*.47);
 float t=mod(clock+.30,1.9),grain=hash(floor(world*130.));
 float ring=exp(-pow((rad-1.72*t)/.026,2.))*sin(3.14159*t/1.9)*(1.-smoothstep(1.8,4.1,clock));
 float shock=clock-12.4;ring+=exp(-pow((rad-3.15*shock)/.048,2.))*smoothstep(0.,.23,shock)*(1.-smoothstep(.6,1.5,shock));
 base+=vec3(.58,.63,.83)*ring*(.08+.64*grain)*(.24+.76*pow(.5+.5*sin(a*4.+clock),2.));
 base+=ref*(.15+.060*wav)*exp(-rad*.069);
 gl_FragColor=vec4(base,1.-smoothstep(7.,30.,rad));}`}));
 ground.renderOrder=-900;return {u,ground};
}
