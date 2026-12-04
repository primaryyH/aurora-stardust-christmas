const fullscreenVertex = `
varying vec2 coord;
void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
`;
export function createPost(THREE,renderer,width,height) {
  const target=(w,h,depth=false)=>new THREE.WebGLRenderTarget(w,h,{
    type:THREE.HalfFloatType, depthBuffer:depth, stencilBuffer:false,
    minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter
  });
  const main=target(width,height,true);
  main.depthTexture=new THREE.DepthTexture(width,height,THREE.UnsignedIntType);
  const w=Math.max(1,Math.floor(width/4)),h=Math.max(1,Math.floor(height/4));
  const half=target(Math.ceil(width/2),Math.ceil(height/2)), reduced=target(w,h), quarter=target(w,h),soft=target(w,h);
  const camera=new THREE.Camera(),screen=new THREE.Scene();
  const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2));quad.frustumCulled=false;screen.add(quad);
  const pass=(frag,uniforms)=>new THREE.ShaderMaterial({vertexShader:fullscreenVertex,fragmentShader:frag,uniforms,depthTest:false,depthWrite:false});
  const down=pass(`varying vec2 coord;uniform sampler2D source;uniform vec2 delta;
    void main(){
      vec3 c=texture2D(source,coord+delta).rgb+texture2D(source,coord-delta).rgb+
        texture2D(source,coord+vec2(delta.x,-delta.y)).rgb+texture2D(source,coord+vec2(-delta.x,delta.y)).rgb;
      gl_FragColor=vec4(c*.25,1.);
    }`,{source:{value:null},delta:{value:new THREE.Vector2()}});
  const blur=pass(`varying vec2 coord; uniform sampler2D source; uniform vec2 stepSize;uniform float threshold;
    vec3 sampleGlow(vec2 uv) {
      vec3 c=texture2D(source,uv).rgb;
      return c*(1.-threshold+threshold*smoothstep(.18,1.12,max(c.r,max(c.g,c.b))));
    }
    void main(){
      vec3 c=sampleGlow(coord)*.227027;
      c+=(sampleGlow(coord+stepSize*1.384615)+sampleGlow(coord-stepSize*1.384615))*.316216;
      c+=(sampleGlow(coord+stepSize*3.230769)+sampleGlow(coord-stepSize*3.230769))*.070270;
      gl_FragColor=vec4(c,1.);
    }`,{source:{value:null},stepSize:{value:new THREE.Vector2()},threshold:{value:1}});
  const finish=pass(`varying vec2 coord;
    uniform sampler2D frame,glow,depthMap;uniform float focus,macro,nearP,farP;uniform vec2 pixel;
    void main(){
      float depth=texture2D(depthMap,coord).r;
      float distance=nearP*farP/(farP-depth*(farP-nearP));
      float coc=depth<.99999?clamp(macro*abs(1.-focus/distance)*7.,0.,4.5):0.;
      vec3 c=texture2D(frame,coord).rgb;
      if(coc>.22){
        for(int i=0;i<12;i++){
          float a=float(i)*2.399963;
          vec2 d=vec2(cos(a),sin(a))*sqrt((float(i)+.5)/12.)*coc*pixel;
          c+=texture2D(frame,coord+d).rgb;
        }
        c/=13.;
      }
      c+=texture2D(glow,coord).rgb*.27;
      float peak=max(.00001,max(c.r,max(c.g,c.b)));
      float roll=peak<.58?peak:.58+.42*(1.-exp(-max(0.,peak-.58)/.52));
      c*=roll/peak;
      c=mix(12.92*c,1.055*pow(max(c,vec3(0.)),vec3(1./2.4))-.055,step(vec3(.0031308),c));
      // Fixed screen-space dither for clean deep-blue gradients in 8-bit output.
      float noise=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor=vec4(c+noise/255.,1.);
    }`,{frame:{value:main.texture},glow:{value:soft.texture},depthMap:{value:main.depthTexture},
      focus:{value:2},macro:{value:1},nearP:{value:.06},farP:{value:165},pixel:{value:new THREE.Vector2(1/width,1/height)}});
  function draw(material,dest) {
    quad.material=material;renderer.setRenderTarget(dest);renderer.render(screen,camera);
  }
  return function render(scene,camera,overlay,optics) {
    renderer.setRenderTarget(main);renderer.clear();renderer.render(scene,camera);
    down.uniforms.source.value=main.texture;down.uniforms.delta.value.set(.5/width,.5/height);draw(down,half);
    down.uniforms.source.value=half.texture;down.uniforms.delta.value.set(1/width,1/height);draw(down,reduced);
    blur.uniforms.source.value=reduced.texture;blur.uniforms.threshold.value=1;
    blur.uniforms.stepSize.value.set(1/w,0);draw(blur,quarter);
    blur.uniforms.source.value=quarter.texture;blur.uniforms.threshold.value=0;
    blur.uniforms.stepSize.value.set(0,1/h);draw(blur,soft);
    finish.uniforms.focus.value=optics.focus;finish.uniforms.macro.value=optics.macro;
    draw(finish,null);renderer.autoClear=false;renderer.clearDepth();renderer.render(overlay.scene,overlay.camera);renderer.autoClear=true;
  };
}
