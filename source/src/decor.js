import {T,V,TAU,geom,random} from './common.js';

// Analytic particle shells share a single draw. Each jewel carries its own
// surface normal, anchor and moving frame, including during its flight.
export function decorations(root,tips,c,height,preview){
 const p=[],n=[],anchors=[],props=[],styles=[],r=random(c.seed+714);
 const choices=[...tips].filter(t=>t.level<.96).map(t=>[r(),t]).sort((a,b)=>a[0]-b[0]);
 for(let i=0;i<Math.min(c.ornaments,choices.length);i++){
  const {p:tip,a,level}=choices[i][1],type=i%8===0?'bow':i%11===3?'snow':i%13===5?'cone':'ball';
  const size=(type==='bow'?.39:type==='snow'?.17:type==='cone'?.14:.104+.052*r())*(1-.30*level);
  const pos=tip.clone().multiply(V(1.035,1,1.035));pos.y-=type==='bow'?.02:size*1.23;
  const t0=8.68+level*1.25+r()*.99,angle=Math.PI/2-a,travel=1.6+.99*r();
  const k=(type==='bow'?620:type==='snow'?280:440)*(preview?.70:1);
  for(let j=0;j<k;j++){
   let v,norm,mat;
   if(type==='bow'){
    let sign=r()<.5?-1:1,u=r(),w=(r()-.5)*2,tail=r()<.32,theta=u*TAU;
    if(tail)v=V(sign*(.12+.43*u+.11*w),-.06-.85*u+.065*w*u,.12*Math.sin(u*6)+.09);
    else v=V(sign*(.02+.65*Math.sin(theta*.5)),.25*Math.sin(theta)+.21*Math.sin(theta*.5)+w*.10,.21*Math.sin(theta)+.12*w);
    norm=V(.32*sign,Math.cos(theta)*.62,.9).normalize();mat=Math.abs(w)>.92?1:0;
   }else if(type==='snow'){
    let a=Math.floor(r()*6)*TAU/6,u=r(),fork=u>.41&&r()<.51,w=fork?(r()<.5?1:-1)*.26*r():0;
    v=V(u*Math.cos(a)-w*Math.sin(a),u*Math.sin(a)+w*Math.cos(a),(r()-.5)*.025);norm=V(0,.18,.98);mat=2;
   }else{
    const y=1-2*(j+.5)/k,phi=j*2.39996+.07*r(),rad=Math.sqrt(Math.max(0,1-y*y));norm=V(rad*Math.cos(phi),y,rad*Math.sin(phi));v=norm.clone();
    if(type==='cone'){let s=.61*(.72+.28*Math.cos(phi*6+y*19));v.x*=s;v.z*=s;v.y*=1.31;mat=3;}
    else{mat=i%4===0?2:i%3===0?1:0;if(Math.abs(y)<.06&&i%3===2)mat=1;
     if(j<k*.055){v.set(.17*Math.cos(phi),1.03+.18*r(),.17*Math.sin(phi));mat=1;}}
   }
   p.push(v.x*size,v.y*size,v.z*size);n.push(norm.x,norm.y,norm.z);
   anchors.push(pos.x,pos.y,pos.z);props.push(t0,angle,travel,r());styles.push(mat,r(),r());
  }
 }
 const uniforms={time:{value:0},pixels:{value:height},tint:{value:new T.Color()}};
 const m=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:true,
 vertexShader:`uniform float time,pixels;uniform vec3 tint;attribute vec3 surf,anchor,beadStyle;attribute vec4 flight;varying vec3 col;varying float power;
 void main(){float k=smoothstep(flight.x,flight.x+1.2,time),free=1.-k;float rot=flight.y+free*1.2;
 mat2 basis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));vec3 local=position;local.xz=basis*local.xz;vec3 p=anchor+local*(.30+.70*k);
 vec2 radial=normalize(anchor.xz);p.xz+=radial*(flight.z*free)+vec2(-radial.y,radial.x)*sin(free*3.14)*.37;
 float gather=free*free*.28;p+=vec3(cos(flight.w*56.),sin(flight.w*43.),sin(flight.w*37.))*gather;
 p.y+=free*.31+sin(k*3.14)*.18;
 vec3 N=surf;N.xz=basis*N.xz;N=normalize(normalMatrix*N);
 vec3 mv=(modelViewMatrix*vec4(p,1.)).xyz;gl_Position=projectionMatrix*vec4(mv,1.);
 vec3 pigment=beadStyle.x<.5?vec3(.75,.022,.054):beadStyle.x<1.5?vec3(.96,.57,.16):beadStyle.x<2.5?vec3(.63,.82,.99):vec3(.43,.24,.12);
 float rim=pow(1.-abs(N.z),2.5),spec=pow(max(0.,dot(N,normalize(vec3(-.4,.50,.81)))),13.);
 col=pigment*(.27+.78*max(0.,dot(N,normalize(vec3(-.55,.52,.65))))+.61*rim)+vec3(1.,.88,.70)*spec*1.8+tint*rim*.19;
 col*=.71+.56*beadStyle.y;power=smoothstep(0.,.30,k)*(.65+.31*beadStyle.z);
 gl_PointSize=clamp((.008+.009*beadStyle.z)*pixels*projectionMatrix[1][1]/max(.3,-mv.z),1.,32.);}`,
 fragmentShader:`varying vec3 col;varying float power;void main(){vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);float a=power*(1.-smoothstep(.03,1.,d));if(a<.09)discard;gl_FragColor=vec4(col,a);}`});
 const obj=new T.Points(geom({position:[p,3],surf:[n,3],anchor:[anchors,3],flight:[props,4],beadStyle:[styles,3]}),m);obj.frustumCulled=false;obj.renderOrder=2;root.add(obj);
 return uniforms;
}
