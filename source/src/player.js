import {createFilm} from './film.js';
const el=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'), main=document.querySelector('main');
const query=new URLSearchParams(location.search), offline=window.EMBEDDED_PROJECT;
const config=offline?.config ?? await fetch('./config.json').then(r=>r.json());
if(offline)config.fontSources=offline.fonts;
const source=offline?.source ?? await fetch('./src/tree.js').then(r=>r.text());
const exporting=query.has('render');
const width=exporting?Number(query.get('width')):Math.min(config.preview.width,Math.round(innerWidth*devicePixelRatio/2)*2);
const height=exporting?Number(query.get('height')):Math.round(width*config.height/config.width);

main.style.aspectRatio=config.width+'/'+config.height;
main.style.width='min(100vw,'+(100*config.width/config.height)+'vh)';
if(exporting)document.body.classList.add('export');
try{
  const film=await createFilm(canvas,config,source,{width,height,preview:!exporting&&query.get('quality')!=='high'});
  film.draw(0);el('status').textContent='';
  if(exporting){
    window.film=film;
  }else{
    const audio=new Audio(offline?.audio ?? './audio/preview.m4a');
    audio.preload='none';
    let base=0,origin=performance.now(),playing=true,muted=true,timer;
    const now=()=>Math.min(config.duration,playing?base+(performance.now()-origin)/1000:base);
    function jump(t){
      base=t;origin=performance.now();
      if(!muted){audio.currentTime=t;if(playing)audio.play().catch(()=>{});}
      film.draw(t);
    }
    function toggle(){
      if(playing){base=now();playing=false;audio.pause();}
      else{playing=true;jump(base>=config.duration?0:base);}
      el('play').textContent=playing?'暂停':'播放';el('play').ariaLabel=el('play').textContent;
    }
    function controls(){
      main.classList.add('active');clearTimeout(timer);
      timer=setTimeout(()=>main.classList.remove('active'),1700);
    }
    main.onpointermove=controls;main.ontouchstart=controls;
    el('play').onclick=toggle;el('seek').max=config.duration;
    el('seek').oninput=e=>jump(Number(e.target.value));
    el('sound').onclick=async()=>{
      muted=!muted;
      if(muted)audio.pause();else{audio.currentTime=now();if(playing)await audio.play().catch(()=>{muted=true;});}
      el('sound').textContent=muted?'声音关':'声音开';el('sound').ariaLabel=muted?'开启声音':'关闭声音';controls();
    };
    el('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():main.requestFullscreen();
    document.addEventListener('keydown',e=>{if(e.code==='Space'&&!['INPUT','BUTTON'].includes(e.target.tagName)){e.preventDefault();toggle();controls();}});
    function frame(){
      let t=now();
      if(playing&&t>=config.duration){film.draw(t);playing=false;base=config.duration;audio.pause();el('play').textContent='重播';el('play').ariaLabel='重播';controls();}
      if(playing)film.draw(t);
      el('seek').value=t;el('clock').value='0:'+String(Math.floor(t)).padStart(2,'0');
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }
}catch(error){el('status').textContent='三维场景加载失败 · '+error.message;window.filmError=String(error);console.error(error);}
