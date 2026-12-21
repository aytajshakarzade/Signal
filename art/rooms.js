// Workspace dioramas. Geometry is created lazily and reused by the scene, dock and cards.
import * as T from 'three';
import {group,box,mesh,ball,disc,tube,arrow,coat,chart,calendar,player,chat,heart,check,shine,illustration} from './model.js';

const pi=Math.PI, tau=pi*2;
const ink=coat('#221837'), ice=coat('#faf8ff'), silver=coat('#e8e1ff',1.34);
const lime=coat('#cbff43'), grape=coat('#7941ff'), pink=coat('#ff4788'), blue=coat('#48dfff'), lavender=coat('#c9b2ff'), gold=coat('#ffbb36');
const loop=(g,r,w,m,...p)=>mesh(g,new T.TorusGeometry(r,w,12,52),m,...p);
const pill=(g,r,h,m,...p)=>mesh(g,new T.CapsuleGeometry(r,h,6,24),m,...p);
const each=(n,fn)=>Array.from({length:n},(_,i)=>fn(i,i*tau/n));
function person(g,m,x,y,z){
  const o=group(g,x,y,z);
  ball(o,.49,m,0,.51,0);
  ball(o,.8,m,0,-.51,0).scale.set(1,.62,.74);
  return o;
}
function paper(g,m,x,y,z){
  const o=group(g,x,y,z);
  box(o,2.32,2.8,.18,.09,m);
  box(o,1.76,.64,.1,.05,grape,0,.77,.11);
  each(4,i=>box(o,i===3?1.1:1.76,.105,.09,.04,ink,i===3?-.33:0,.18-i*.31,.105));
  return o;
}
function build(name){
  const scene=new T.Scene(),stage=group(scene),g=group(stage);
  const wave=(t,i)=>Math.sin(t*2.1+i);
  let pose=()=>{};
  switch(name){
    case 'overview':{
      const {mimo,eyes,reactions}=illustration(new T.Scene());
      g.add(mimo);
      reactions.slice(0,3).forEach(o=>g.add(o));
      const orbit=loop(g,2.27,.019,silver);orbit.rotation.set(1.1,.04,-.38);
      pose=t=>{
        mimo.rotation.set(-.1,-.14+.18*Math.sin(t),-.14);
        eyes.forEach(o=>o.scale.y=1-.97*Math.max(0,Math.cos(t*1.82+1.45))**100);
        reactions.slice(0,3).forEach((o,i)=>{
          const a=.58+i*tau/3+.19*Math.sin(t*.8);
          o.scale.setScalar(.67);
          o.position.set(2.16*Math.cos(a),1.51*Math.sin(a),.84*Math.sin(2*a));
          o.rotation.set(.12,.5*wave(t*.45,i),.24*Math.sin(t+i));
        });
      };
      break;
    }
    case 'lab':{
      // A caption under a moving optical scanner.
      paper(g,ice,-.38,0,-.2).rotation.z=.21;
      const glass=group(g,.4,.36,.66);
      loop(glass,.92,.17,blue);loop(glass,.74,.07,silver);
      pill(glass,.2,1.14,ink,0,-1.68).rotation.z=0;
      glass.rotation.z=.74;
      const beam=box(glass,1.35,.068,.15,.03,lime,0,0,.08);
      pose=t=>{glass.position.x=.34+.54*Math.sin(t*1.46);glass.position.y=.37+.28*Math.cos(2*t);beam.position.y=.32*Math.sin(4*t);};
      break;
    }
    case 'studio':{
      box(g,3.43,2.32,.6,.26,grape,0,-.26);
      const p=group(g,0,-.18,.5);player(p);p.scale.setScalar(1.34);
      const hinge=group(g,-1.67,1.03,.02);
      box(hinge,3.42,.48,.54,.1,ink,1.66);
      each(6,i=>box(hinge,.25,.45,.06,.028,ice,.24+i*.54,0,.27).rotation.z=-.42);
      box(g,2.76,.09,.08,.04,lavender,0,-1.08,.34);
      const cursor=ball(g,.15,lime,0,-1.08,.42);
      pose=t=>{hinge.rotation.z=.04+.3*Math.abs(Math.sin(t*1.67));cursor.position.x=1.31*Math.sin(t);};
      break;
    }
    case 'calendar':{
      const tiles=calendar(g);
      pose=t=>tiles.forEach((o,i)=>o.position.z=.26+.32*Math.max(0,Math.cos(t*3.1-i*.88))**6);
      break;
    }
    case 'trends':{
      each(3,i=>loop(g,.64+i*.54,.064,[ice,pink,gold][i],0,0,-.27*i));
      const spark=arrow(g,3.45,.34,pink);spark.position.z=.36;
      const tail=each(5,i=>ball(g,.19-i*.025,lime));
      pose=t=>{spark.position.set(.21*Math.sin(t*2),.21*Math.sin(t*2),.45);tail.forEach((o,i)=>{const a=t*1.65-i*.25;o.position.set(1.76*Math.cos(a),1.76*Math.sin(a),.6);});};
      break;
    }
    case 'connections':{
      const links=each(2,i=>{
        const o=group(g,i?.68:-.68,0,0);
        const path=new T.CatmullRomCurve3([[-.56,.54],[.56,.54],[1,0],[.56,-.54],[-.56,-.54],[-1,0]].map(([x,y])=>new T.Vector3(x,y,0)),true);
        mesh(o,new T.TubeGeometry(path,60,.22,18,true),i?blue:grape);
        return o;
      });
      g.rotation.z=.48;
      pose=t=>links.forEach((o,i)=>{o.rotation.x=(i?1:-1)*.76+.31*Math.sin(t*1.45);o.position.x=(i?1:-1)*(.76+.12*Math.sin(t*2));});
      break;
    }
    case 'reports':{
      const bars=chart(g);
      pose=t=>bars.forEach((bar,i)=>bar.scale.y=.88+.18*wave(t,i));
      break;
    }
    case 'library':{
      box(g,3.52,2.62,.26,.13,gold,0,0,-.64);
      box(g,1.46,.68,.28,.14,gold,-1.03,1.28,-.64);
      const pages=each(3,i=>paper(g,[blue,lavender,ice][i],0,.14,i*.34-.32));
      box(g,3.55,1.82,.35,.17,coat('#ff8421'),0,-.57,.8).rotation.x=-.14;
      box(g,1.1,.18,.12,.05,ice,0,-.46,.99);
      pose=t=>pages.forEach((o,i)=>{o.rotation.z=(1-i)*.24+.08*wave(t,i);o.position.y=.14+.24*wave(t,i);});
      break;
    }
    case 'campaigns':{
      const horn=group(g);
      mesh(horn,new T.CylinderGeometry(1.15,.48,2.1,60),pink).rotation.z=-pi/2;
      loop(horn,1.12,.14,ice,1.05,0,0).rotation.y=pi/2;
      disc(horn,.99,.16,ink,1.06,0,0).rotation.y=pi/2;
      ball(horn,.41,lime,1.15);
      pill(horn,.28,1.14,ink,-.59,-.87).rotation.z=.24;
      ball(horn,.54,ice,-1,0,0);
      horn.rotation.set(.08,-.48,.35);
      const sound=each(3,i=>loop(horn,1,.052,lime,1.45+i*.3,0,0));
      pose=t=>sound.forEach((o,i)=>{o.rotation.y=pi/2;o.scale.setScalar(.22+.15*i+.12*wave(t,-i));});
      break;
    }
    case 'brand':{
      const swatches=[grape,pink,gold,lime,blue].map((m,i)=>{
        const o=group(g,-.22,-1.14,(i-2)*.26);
        box(o,1.04,3.16,.23,.11,ice,0,1.12);
        box(o,.89,1.87,.08,.04,m,0,1.65,.13);
        disc(o,.133,.105,ink,0,.04,.12);
        return o;
      });
      pose=t=>swatches.forEach((o,i)=>o.rotation.z=(i-2)*(.46+.16*Math.sin(t*1.43)));
      break;
    }
    case 'competitors':{
      const pods=each(2,i=>{
        const o=group(g,i?.94:-.94);
        box(o,1.56,1.8,1.38,.19,i?grape:blue,0,-.38);
        const winner=shine(o,.46,gold);winner.position.y=1.2;
        return o;
      });
      pose=t=>pods.forEach((o,i)=>{o.position.y=.43*wave(t,i*pi);o.children[1].rotation.y=t;});
      break;
    }
    case 'workspace':{
      const layers=each(3,i=>box(g,2.72,.43,2.72,.2,[grape,ice,blue][i],0,(i-1)*.8));
      g.rotation.x=.38;
      pose=t=>layers.forEach((o,i)=>o.rotation.y=.68+.36*wave(t*.6,i));
      break;
    }
    case 'team':{
      const people=[blue,lime,grape].map((m,i)=>person(g,m,(i-1)*1.26,0,i===1?.65:-.26));
      pose=t=>people.forEach((o,i)=>o.position.y=(i===1?.3:-.25)+.25*wave(t,i*1.7));
      break;
    }
    case 'rewards':{
      box(g,2.6,1.82,2,.18,pink,0,-.47);
      box(g,.47,1.86,2.08,.06,gold,0,-.48);
      const lid=group(g,0,.6);
      box(lid,2.83,.52,2.15,.13,grape);box(lid,.49,.56,2.17,.05,gold);
      for(const sign of [-1,1]){const ribbon=loop(lid,.45,.13,gold,sign*.42,.59);ribbon.scale.y=.62;ribbon.rotation.z=sign*.51;}
      pose=t=>{lid.position.y=.64+.42*Math.max(0,Math.sin(2.45*t));lid.rotation.z=.11*Math.sin(2.45*t);};
      break;
    }
    case 'billing':{
      box(g,3.54,2.16,.22,.11,grape);box(g,.68,.48,.09,.045,gold,-1,.44,.13);
      each(4,i=>box(g,.53,.14,.1,.05,ice,-1.08+i*.72,-.53,.12));
      const coin=group(g,1.19,.67,.44);
      disc(coin,.84,.27,gold);loop(coin,.69,.04,ice,0,0,.15);arrow(coin,1,.16,ink).position.z=.19;
      pose=t=>{coin.rotation.y=t*1.6;coin.position.y=.72+.22*Math.sin(2*t);};break;
    }
    case 'settings':{
      loop(g,1.07,.49,silver);disc(g,.56,.51,grape);
      each(10,(i,a)=>box(g,.64,.76,.68,.14,silver,Math.sin(a)*1.55,Math.cos(a)*1.55).rotation.z=-a);
      pose=t=>g.rotation.z=-t*.53;break;
    }
    case 'admin':{
      const dial=group(g);
      for(let i=1;i<=3;i++)loop(dial,.56*i,.06,blue);
      const hand=box(dial,.14,1.71,.11,.05,lime);
      each(3,i=>ball(dial,.14,pink,i-.85,i%2?.83:-.5,.01));
      pose=t=>{hand.position.set(.85*Math.sin(t),.85*Math.cos(t),.15);hand.rotation.z=-t;};break;
    }
    case 'assistant':{
      const o=group(g);chat(o);o.scale.setScalar(2.72);
      pose=t=>o.children.slice(-3).forEach((b,i)=>b.position.y=.08*wave(t,-i));break;
    }
    case 'engagement':heart(g);g.scale.setScalar(2.82);pose=t=>g.scale.setScalar(2.66+.24*Math.sin(3*t));break;
    case 'idea':{
      ball(g,1.16,gold,0,.46);
      each(3,i=>loop(g,.49-i*.05,.14,silver,0,-.72-i*.26).rotation.x=pi/2);
      const rays=each(5,(i,a)=>shine(g,.26,ice));
      pose=t=>rays.forEach((o,i)=>{const a=.19+.7*i;o.position.set(1.66*Math.cos(a),.33+1.58*Math.sin(a),.1);o.rotation.y=t+i;});break;
    }
    default:check(g);g.scale.setScalar(2.5);
  }
  return {scene,stage,pose};
}

// Compact views share one WebGL context. Copy only the current viewport into each slot.
export function createWorkspace(){
  const canvas=document.createElement('canvas');
  const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  renderer.setSize(1280,540,false);
  renderer.setScissorTest(true);
  const camera=new T.PerspectiveCamera(29,1,.1,60);
  const rooms=new Map();
  function render(scene,cam,target,w,h){
    const ctx=target.getContext('2d',{willReadFrequently:w===128});
    if(!ctx||context.isContextLost())return false;
    renderer.setViewport(0,0,w,h);renderer.setScissor(0,0,w,h);
    renderer.render(scene,cam);
    if(target.width!==w||target.height!==h){target.width=w;target.height=h;}
    ctx.clearRect(0,0,w,h);
    ctx.drawImage(canvas,0,540-h,w,h,0,0,w,h);
    return true;
  }
  function model(target,key,{time=0,spin=0,tilt=0,zoom=1,mini=false}={}){
    if(!rooms.has(key))rooms.set(key,build(key));
    const {scene,stage,pose}=rooms.get(key);
    const h=mini?128:Math.min(540,Math.max(248,Math.round(target.clientHeight*1.65)));
    const w=mini?128:Math.min(1100,Math.round(h*Math.max(1,target.clientWidth/Math.max(1,target.clientHeight))));
    camera.aspect=w/h;camera.position.z=9.8;camera.updateProjectionMatrix();
    stage.rotation.set(.16+tilt,-.32+spin,-.08+.04*Math.sin(time*1.18),'ZXY');
    stage.position.y=.075*Math.sin(time*1.65);
    stage.scale.setScalar(zoom);
    pose(time);
    return render(scene,camera,target,w,h);
  }
  // Match the accessible SVG axes exactly. Only the depth axis is sheared.
  const plot=new T.Scene(),ortho=new T.OrthographicCamera(0,560,140,0,.1,100);
  ortho.position.z=50;
  const unit=new T.BoxGeometry(1,1,1);
  const paints=[0x6933e9,0xac88ff,0xb59aff,0x412777,0x8754ef,0x6731bc].map(color=>new T.MeshBasicMaterial({color}));
  const selected=[0xb91e67,0xff84c0,0xff96c5,0x84285a,0xf4408f,0xc03a77].map(color=>new T.MeshBasicMaterial({color}));
  function graph(target,values,index,yaw=0){
    const gap=512/values.length,width=Math.min(68,gap*.7),z=Math.min(7,gap*.14);
    while(plot.children.length<values.length)mesh(plot,unit,paints);
    plot.children.forEach((bar,i)=>{
      const h=values[i];
      bar.visible=h>0;
      if(!bar.visible)return;
      bar.material=i===index?selected:paints;
      bar.position.set(24+gap*(i+.5),24+h/2,-z/2);
      bar.scale.set(width,h,z);
    });
    ortho.updateProjectionMatrix();
    ortho.projectionMatrix.elements[8]=-(1+yaw*.8)*2/560;
    ortho.projectionMatrix.elements[9]=-2/140;
    // Cancel the camera translation before projecting the depth offset.
    ortho.projectionMatrix.elements[12]+=50*ortho.projectionMatrix.elements[8];
    ortho.projectionMatrix.elements[13]+=50*ortho.projectionMatrix.elements[9];
    return render(plot,ortho,target,Math.min(1280,Math.max(560,target.clientWidth*2)),280);
  }
  // Architectural forms in the background are rendered once per route, then moved
  // as a separate layer so reading a report does not keep the GPU busy.
  const space=new T.Scene(),wide=new T.PerspectiveCamera(40,16/9,.1,90);
  wide.position.z=12;
  const block=new T.BoxGeometry(1,1,1);
  const sphere=new T.SphereGeometry(1,22,18);
  const circle=new T.TorusGeometry(1,.042,8,64);
  function environment(target,name,base,glow){
    space.clear();
    const main=coat(base),accent=coat(glow);
    const colors=[main,accent,main,silver];
    const add=(geometry,i,x,y,z,s)=>{
      const o=mesh(space,geometry,colors[i%4],x,y,z);
      o.scale.setScalar(s);return o;
    };
    if(['calendar','library','studio','billing','brand'].includes(name)){
      const step={calendar:.1,library:.19,studio:.32,billing:.47,brand:.65}[name];
      each(32,(i,a)=>{
        const card=add(block,i,7*Math.cos(a),4.3*Math.sin(a),1.7*Math.sin(a*3),1);
        card.scale.set(2.7,1.46,.18);
        card.rotation.set(.44,i*step,a+.6);
      });
    }else if(['trends','reports','competitors','admin'].includes(name)){
      const pitch={trends:3,competitors:7,reports:4,admin:2}[name];
      each(54,(i,a)=>{
        const h=2.1+1.6*Math.cos(a*pitch)+.5*Math.sin(i*3.9);
        const col=add(block,i,7.6*Math.sin(a),-3.4+.41*h,5*Math.cos(a),1);
        col.scale.set(.48,h,.56);col.rotation.y=a;
        add(sphere,i,7.6*Math.sin(a),-3.1+.95*h,5*Math.cos(a),.12);
      });
    }else if(['team','workspace','lab','connections','assistant'].includes(name)){
      const twists={team:2,workspace:1.5,lab:3,connections:1,assistant:2.7}[name];
      each(70,(i,a)=>{
        const x=(i-35)*.27,y=3.9*Math.sin(twists*a),z=2*Math.cos(twists*a);
        add(sphere,i,x,y,z,.2+.22*Math.abs(Math.sin(a*2)));
        add(sphere,i+2,x,-y,-z,.18);
        if(i%2===0){
          const rod=add(block,i,x,0,0,1);
          rod.scale.set(.047,2*Math.hypot(y,z),.047);rod.rotation.x=Math.atan2(z,y);
        }
      });
    }else{
      const offset={overview:.12,campaigns:.42,rewards:.68,settings:1.3}[name]||0;
      each(13,(i,a)=>{
        const hoop=add(circle,i,Math.sin(a+offset)*3,Math.cos(a*2)*1.5,-1+i*.19,3.25+i*.21);
        hoop.rotation.set(.47+offset,.36*Math.cos(a),i*.29);
      });
    }
    return render(space,wide,target,960,540);
  }
  return {model,graph,environment};
}
