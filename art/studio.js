import * as T from 'three';
import {illustration,journey} from './model.js';

const clamp=(v,min=0,max=1)=>Math.min(max,Math.max(min,v));
const smooth=(a,b,p)=>{const t=clamp((p-a)/(b-a));return t*t*(3-2*t);};
const tau=Math.PI*2;
const paths=[
  [[-2.26,1.42,.49,.83],[-2.22,-1.27,.5,.74],[-2.21,.9,.67,.7]],
  [[2.19,1.51,.49,.81],[1.91,1.425,.24,.82],[1.92,1.36,.42,.82]],
  [[1.79,-1.27,1.04,.891],[2.14,-1.17,.95,.68],[-1.79,-1.04,1.12,.76]],
  [[2.42,-.4,0,0],[2,-1,0,0],[1.47,-.96,1.48,1.21]]
];
const accents=[[-1.73,-1.47,1.1],[.79,2.15,-.17],[2.68,-.34,.31],[-2.63,-.43,.36],[-.5,-2.03,.32]];
export function createStudio(canvas){
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context) return null;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(30,1,.1,35);
  const models=illustration(scene);
  let travel;
  const {turntable,mimo,stats,plan,bars,tiles,eyes,reactions,stars,beads,rings}=models;
  let width=0,height=0,quality=1,late=0;
  function size(){
    width=canvas.clientWidth;
    height=canvas.clientHeight;
    if(!width||!height)return;
    const pixelRatio=Math.min(devicePixelRatio,1.85,1480/Math.max(width,height))*quality;
    renderer.setSize(Math.round(width*pixelRatio),Math.round(height*pixelRatio),false);
    camera.aspect=width/height;
    camera.position.z=Math.max(5.46,6.9/camera.aspect)/(2*Math.tan(Math.PI/12));
    camera.updateProjectionMatrix();
  }
  size();
  new ResizeObserver(size).observe(canvas);
  function draw({p=0,t=0,x=0,y=0,spin=0,tilt=0,burst=0,quiet=false,elapsed=0,trip,choice}={}){
    if(!width||!height)return;
    if(!quiet && quality>.68){
      late=elapsed>46?late+(elapsed>120?2:1):Math.max(0,late-1);
      if(late>=10){quality=elapsed>120||quality<1 ? .67 : .81; late=0;size();}
    }
    if(trip!==undefined){
      travel ||= journey(scene,camera,models);
      travel({trip,t,x,y,spin,tilt,burst,quiet,choice});
      renderer.render(scene,camera);
      return;
    }
    const first=smooth(.01,1,p),second=smooth(1,2,p);
    const mix=(a,b,c)=>a+(b-a)*first+(c-b)*second;
    const float=quiet?0:Math.sin(t*1.61)*.083;
    const slow=quiet?0:Math.sin(t*.86);
    turntable.rotation.set(.025+y*.22+tilt+float*.37,spin+x*.38+.11*slow,.022*x,'ZXY');
    turntable.position.y=float;
    const jump=Math.sin(burst*Math.PI);
    const small=smooth(.03,.92,p);
    mimo.scale.setScalar((1-.56*small)*(1+.1*jump));
    mimo.position.set(mix(0,-1.45,1.42),mix(0,1.48,1.39)+.16*jump,mix(0,.12,.35));
    mimo.rotation.set(-.08+float*.29,mix(-.396,.37,-.33)+tau*(first+second),mix(-.12,.13,-.18)-jump*.22,'ZXY');
    const blink=quiet?1:1-.958*Math.pow(Math.max(0,Math.cos(1.62*t+2.06)),132);
    eyes.forEach((eye,i)=>eye.scale.y=i?blink:Math.min(blink,1-.966*jump**3));
    const grow=smooth(.31,.985,p)*(1-smooth(1.02,1.63,p));
    stats.visible=grow>.008;
    if(stats.visible){
      stats.scale.setScalar(grow);
      stats.rotation.set(.18,-.38-(1-first)*2.1+second*2.3,-.066);
      stats.position.set(.11,-.055-(1-grow)*1.3,.01);
      bars.forEach((bar,i)=>bar.scale.y=.15+.85*smooth(.31+i*.065,.74+i*.058,p)+.085*Math.sin(t*2+i)*(!quiet)+.15*jump);
    }
    const page=smooth(1.32,1.998,p);
    plan.visible=page>.008;
    if(plan.visible){
      plan.scale.setScalar(page);
      plan.rotation.set(.11,.286-(1-page)*2.1,-.122+.025*slow);
      plan.position.set(-.18,-.085-(1-page),.04);
      tiles.forEach((tile,i)=>tile.position.z=.253+.099*Math.max(0,Math.sin(t*2.27-i*.89))**4+.154*jump);
    }
    reactions.forEach((obj,i)=>{
      const path=paths[i],val=k=>mix(path[0][k],path[1][k],path[2][k]);
      const factor=val(3);
      obj.visible=factor>.016;
      obj.scale.setScalar(factor*(1+.1*jump));
      obj.position.set(val(0)+Math.sin(t*.81+i)*.078-x*.133,val(1)+.107*Math.sin(t*1.55+i)+y*.142,val(2));
      obj.rotation.set(.134+float*1.7,(i%2?-.46:.52)+.23*slow+first*tau-second*tau,(i%2?-.29:.26)+float*.87);
    });
    rings.rotation.set(0,.104*slow,first*1.3+second*1.2+.045*slow);
    stars.forEach((star,i)=>{
      const [sx,sy,sz]=accents[i];
      star.position.set(sx*(1+.13*jump)-x*.12,sy+.095*Math.cos(t*1.5+i)+y*.24,sz);
      star.rotation.set(.11,.34+Math.sin(t+i)*.4,Math.sin(i+t)*.35+first*3+second*3+jump);
    });
    beads.forEach((bead,i)=>{
      const a=(i*2.4+t*.17+first*2+second*2);
      const d=1+.152*jump;
      bead.position.set(2.77*d*Math.cos(a),d*1.67*Math.sin(a)+.55*Math.cos(a*3),.97*Math.sin(i+t*.62));
    });
    renderer.render(scene,camera);
  }
  draw();
  return draw;
}

export {createWorkspace} from './rooms.js';
