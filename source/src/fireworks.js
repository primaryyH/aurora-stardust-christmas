// Ballistic shells, viewed through the same camera and lens as the fir.
const TAU=Math.PI*2;
function randomFrom(seed) {
  return () => {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

function shell(T, scene, event, index) {
  const random=randomFrom(94771+index*9391);
  const group=new T.Group();
  group.position.set(event.x,event.y,event.z??-.58);
  scene.add(group);
  const vel=[], data=[], tail=[];
  const type=event.kind??'sphere';
  const n=type==='ring'?139:type==='willow'?181:type==='star'?149:213;
  const size=event.size??.87;
  const angle=random()*TAU,roll=(random()-.5)*.42;
  for(let i=0;i<n;i++){
    let vx,vy,vz;
    const a=TAU*(i+random()*.78)/n+angle;
    if(type==='ring' && i/n<.84) {
      const b=TAU*(i+random()*.9)/(n*.84)+angle;
      const r=.97+.063*random();
      vx=r*Math.cos(b); vy=r*Math.sin(b)*.94; vz=r*Math.sin(b)*.31+(random()-.5)*.028;
    } else if(type==='star' && i/n<.76) {
      const k=(i/(n*.76))*10, l=Math.floor(k),f=k-l;
      const p0=TAU*l/10+.31,p1=TAU*(l+1)/10+.31;
      const r0=l%2?.48:1,r1=l%2?1:.48;
      vx=(1-f)*r0*Math.cos(p0)+f*r1*Math.cos(p1)+(random()-.5)*.036;
      vy=(1-f)*r0*Math.sin(p0)+f*r1*Math.sin(p1)+(random()-.5)*.036;vz=(random()-.5)*.10;
    } else {
      const z=random()*2-1,r=Math.sqrt(1-z*z);
      const speed=type==='ring'||type==='star'?.13+.41*random():.36+.71*Math.sqrt(random());
      vx=r*Math.cos(a)*speed;vy=z*speed;vz=r*Math.sin(a)*speed;
      if(type==='willow') vy=vy*.76+.21;
    }
    const x=vx*Math.cos(roll)-vy*Math.sin(roll),y=vx*Math.sin(roll)+vy*Math.cos(roll);
    const blink=random(),delay=random()*.072,life=.79+random()*.45,glow=.30+random()*.70;
    const headSize=.022+.044*random();
    for(let j=0;j<11;j++) {
      const lag=j===0?0:(j-1+random())*(type==='willow'?.039:.028);
      vel.push(x,y,vz);
      data.push(delay,life,blink,glow);
      tail.push(lag,headSize,j===0?1:0);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vel,3));
  g.setAttribute('state',new T.Float32BufferAttribute(data,4));
  g.setAttribute('tail',new T.Float32BufferAttribute(tail,3));
  const u={
    uAge:{value:0},uHeight:{value:1284},uShellSize:{value:size},uGravity:{value:type==='willow'?.45:.18},
    uTint:{value:new T.Color(event.color??'#c7ddff').convertLinearToSRGB()},
    uPalette:{value:new T.Color()}
  };
  const mat=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float uAge,uHeight,uShellSize,uGravity;
      attribute vec4 state;attribute vec3 tail;varying float vLight,vWhite,vHead;
      void main(){
        float a=uAge-state.x-tail.x;
        float travel=(1.-exp(-max(a,0.)*2.13))*uShellSize;
        vec3 p=position*travel;
        p.y-=uGravity*max(0.,a)*max(0.,a)*.5*uShellSize;
        float fade=1.-smoothstep(.66*state.y,1.74*state.y+tail.x,uAge);
        float shimmer=.67+.33*sin(uAge*(3.+state.z*5.)+state.z*22.);
        vLight=step(0.,a)*fade*state.w*shimmer*mix(.23*exp(-tail.x*12.),1.,tail.z);
        vWhite=(.20+.63*state.z)*(1.-smoothstep(.2,1.5,uAge))+.12;
        vHead=tail.z;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        float worldWidth=tail.y*mix(.68,1.,tail.z)*(.71+.29*fade);
        gl_PointSize=clamp(worldWidth*projectionMatrix[1][1]*uHeight/max(.4,-mv.z),1.,18.);
      }`,
    fragmentShader:`
      uniform vec3 uTint,uPalette; varying float vLight,vWhite,vHead;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;float d=dot(q,q);
        if(d>=1.||vLight<.0005)discard;
        vec3 base=pow(mix(uTint,uPalette,.105),vec3(2.2));
        vec3 col=mix(base,vec3(1.),vWhite*.68);
        float hot=exp(-3.9*d);
        gl_FragColor=vec4(col*(1.50+.82*vHead*exp(-12.*d)),vLight*hot);
      }`
  });
  const sparks=new T.Points(g,mat);
  sparks.frustumCulled=false;sparks.renderOrder=5;group.add(sparks);

  // Launch and ignition are local optical phenomena. Their geometry remains beside the shell.
  const launch=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      uniform float uAge,uShellSize;varying vec2 vQ;
      void main(){
        float rise=clamp(-uAge/.42,0.,1.);vec2 scale=vec2(.23,.23+.17*rise)*uShellSize;
        vec4 mv=modelViewMatrix*vec4(0.,0.,0.,1.);mv.y-=rise*(.62+rise*.15)*uShellSize;
        vQ=position.xy;mv.xy+=position.xy*scale;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform float uAge;uniform vec3 uTint;varying vec2 vQ;
      void main(){
        vec2 q=vQ;
        float flash=exp(-max(uAge,0.)*13.)*smoothstep(-.07,-.01,uAge);
        float launch=(1.-smoothstep(-.025,.01,uAge))*smoothstep(-.42,-.28,uAge);
        float s=dot(q,q);
        float core=exp(-s*128.);
        float halo=exp(-s*5.);
        float trail=exp(-abs(q.x)*57.)*exp(-abs(q.y+.35)*6.)*(1.-smoothstep(.84,1.,abs(q.y)));
        vec3 tint=pow(uTint,vec3(2.2));
        vec3 rgb=mix(tint,vec3(1.),.65)*core*(flash*1.9+launch*.76)
          +tint*(halo*flash*.09+trail*launch*.18);
        gl_FragColor=vec4(rgb,1.);
      }`
  }));
  launch.renderOrder=5;launch.frustumCulled=false;group.add(launch);
  return (t,color,height)=>{
    const age=t-event.time;
    group.visible=age>-.42&&age<2.46;
    u.uAge.value=age;u.uHeight.value=height;u.uPalette.value.copy(color);
    launch.visible=age<.39;sparks.visible=age>=0;
  };
}
export function makeFireworks(T,scene,config) {
  const events=(config.fireworks??[]).slice(0,config.fireworkCount??Infinity);
  const updates=events.map((e,i)=>shell(T,scene,e,i));
  return (t,color,height)=>{for(const update of updates)update(t,color,height);};
}
