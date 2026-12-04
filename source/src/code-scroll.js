import {T} from './common.js';

// Rasterize syntax once. Sampling the atlas at a time-based offset keeps
// exported frames, paused playback and seeking on the same scroll position.
export function codeScroll(scene, source, config){
 const width=1024, rowHeight=56, rows=80;
 const atlas=document.createElement('canvas');
 atlas.width=width;atlas.height=rowHeight*rows;
 const ctx=atlas.getContext('2d');
 ctx.font='35px "JetBrains Mono",monospace';
 const charWidth=ctx.measureText('0').width;
 const left=82,maxChars=Math.floor((width-left-10)/charWidth);
 let row=0;
 function drawLine(line,number){
  const baseline=row*rowHeight+41;
  if(number!==null){
   ctx.fillStyle='#809eae';
   ctx.fillText(String(number).padStart(2,'0'),12,baseline);
  }
  let x=left;
  for(const match of line.matchAll(/\/\/.*$|'[^']*'|"[^"]*"|\b(?:import|from|export|function|const|let|for|if|return|uniform|float|vec[234]|void|attribute)\b|\b\d+(?:\.\d*)?\b|[A-Za-z_$][\w$]*|\s+|./g)){
   const word=match[0];
   let color='#c8dedf';
   if(word.startsWith('//'))color='#85aaa7';
   else if(/^['"]/.test(word))color='#e3c29e';
   else if(/^\d/.test(word))color='#d8c0d9';
   else if(/^(?:import|from|export|function|const|let|for|if|return|uniform|float|vec[234]|void|attribute)$/.test(word))color='#8fdde0';
   ctx.fillStyle=color;ctx.fillText(word,x,baseline);x+=word.length*charWidth;
  }
  row++;
 }
 for(const [index,line] of source.split('\n').entries()){
  if(row>=rows)break;
  let remaining=line,first=true;
  do{
   const indent=first?'':'  ';
   const limit=maxChars-indent.length;
   let end=Math.min(remaining.length,limit);
   if(remaining.length>limit){
    const boundary=remaining.slice(0,limit).search(/[,(;+\s][^,(;+\s]*$/);
    if(boundary>limit*.48)end=boundary+1;
   }
   drawLine(indent+remaining.slice(0,end),first?index+1:null);
   remaining=remaining.slice(end);first=false;
  }while(remaining.length&&row<rows);
 }
 const texture=new T.CanvasTexture(atlas);
 texture.wrapT=T.RepeatWrapping;texture.minFilter=T.LinearMipmapLinearFilter;
 const uniforms={atlas:{value:texture},offset:{value:0},greeting:{value:0},opacity:{value:config.codeOpacity}};
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
  vertexShader:`varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`uniform sampler2D atlas;uniform float offset,greeting,opacity;varying vec2 at;
   void main(){
    vec4 ink=texture2D(atlas,vec2(at.x,.32+at.y*.475+offset));
    float margin=smoothstep(0.,.028,at.y)*(1.-smoothstep(.972,1.,at.y));
    margin*=1.-smoothstep(.92,1.,at.x);
    float behindTitle=smoothstep(.465,.522,at.y)*(1.-smoothstep(.65,.705,at.y));
    float fade=margin*(1.-.88*behindTitle*greeting);
    gl_FragColor=vec4(ink.rgb,ink.a*opacity*fade);
   }`});
 const plane=new T.Mesh(new T.PlaneGeometry(.53,1.96),material);
 plane.position.set(-.72,0,0);plane.renderOrder=-1;scene.add(plane);
 return (seconds,greeting)=>{
  uniforms.offset.value=seconds*config.codeLinesPerSecond/rows;
  uniforms.greeting.value=greeting;
 };
}
