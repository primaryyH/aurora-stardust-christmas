import {T,smooth} from './common.js';
import {codeScroll} from './code-scroll.js';
export async function lettering(c,source){
 const fonts=[['script','Pinyon Script','PinyonScript.ttf'],['chinese','Noto Sans SC','NotoSansSC-subset.ttf']];
 if(c.codeBackground)fonts.push(['code','JetBrains Mono','JetBrainsMono.ttf']);
 await Promise.all(fonts.map(async ([role,family,file])=>{const url=c.fontSources?.[role]??new URL('assets/fonts/'+file,document.baseURI).href;
  const face=await new FontFace(family,'url("'+url+'")').load();document.fonts.add(face);}));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,0,2);camera.position.z=1;
 const plate=document.createElement('canvas');plate.width=1720;plate.height=600;const d=plate.getContext('2d');d.textAlign='center';
 d.font='198px "'+c.scriptFont+'",cursive';let w=d.measureText(c.title).width;
 if(w>1590)d.font=Math.floor(198*1590/w)+'px "'+c.scriptFont+'",cursive';
 d.fillStyle='#fff0d0';d.fillText(c.title,860,327);
 d.font='44px "'+c.chineseFont+'",serif';d.fillStyle='#f1dfc1';const chars=[...c.subtitle],span=chars.reduce((a,v)=>a+d.measureText(v).width,0)+17*(chars.length-1);
 let x=860-span/2;for(const v of chars){const w=d.measureText(v).width;d.fillText(v,x+w/2,427);x+=w+17;}
 d.strokeStyle='rgba(244,216,169,.65)';d.lineWidth=2;for(const side of [-1,1]){d.beginPath();d.moveTo(860+side*(span/2+39),410);d.lineTo(860+side*(span/2+156),410);d.stroke();}
 const tex=new T.CanvasTexture(plate);tex.colorSpace=T.SRGBColorSpace;
 const mat=new T.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,depthTest:false});
 const m=new T.Mesh(new T.PlaneGeometry(.80,.80*16/9*600/1720),mat);m.scale.setScalar(c.titleScale);m.position.set(-.54,.13,0);scene.add(m);
 const updateCode=c.codeBackground?codeScroll(scene,source,c):null;
 const [fadeStart,fadeEnd]=c.titleFade;
 return {scene,camera,update(t){
  const appear=smooth(fadeStart,fadeEnd,t);
  mat.opacity=.98*appear;m.position.y=.126+.014*appear;
  updateCode?.(t,appear);
 }};
}
