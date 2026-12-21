import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

const pi=Math.PI, tau=pi*2;
const materials=new Map();
// Two softboxes, a lavender bounce and a curved white reflector, in view space.
// Palette values and the final fragment are both expressed in display sRGB.
function coat(hex,finish=.48) {
  const key=hex+':'+finish;
  if(materials.has(key))return materials.get(key);
  const material = new T.ShaderMaterial({
    uniforms:{pigment:{value:new T.Color(hex).convertLinearToSRGB()},finish:{value:finish}},
    vertexShader:`
      varying vec3 N,P;
      void main(){
        N=normalMatrix*normal;
        vec4 eye=modelViewMatrix*vec4(position,1.);
        P=eye.xyz;
        gl_Position=projectionMatrix*eye;
      }`,
    fragmentShader:`
      varying vec3 N,P;
      uniform float finish;
      uniform vec3 pigment;
      float strip(float a,float c,float w,float f){return 1.-smoothstep(w,w+f,abs(a-c));}
      void main(){
        vec3 n=normalize(N),v=normalize(-P),r=reflect(-v,n);
        float fres=pow(clamp(1.-dot(v,n),0.,1.),2.);
        float key=max(dot(n,normalize(vec3(-.53,.76,.54))),0.);
        float fill=max(dot(n,normalize(vec3(.83,.22,.42))),0.);
        float up=smoothstep(-.8,.9,n.y);
        vec3 tint=mix(vec3(.51,.34,.78),vec3(.96,.915,1.),up);
        vec3 c=pigment*(tint*(.77+.27*key+.22*fill)+.11);
        c+=vec3(.14,.084,.28)*pow(max(0.,-n.y),3.);
        vec3 spec=vec3(1.,.982,1.);
        float box=strip(r.y+.23*r.x,.51,.088,.08)*strip(r.x,-.39,.27,.12)*smoothstep(-.1,.4,r.z);
        float edge=strip(r.x-.09*r.y,.83,.031,.063)*strip(r.y,.11,.22,.21);
        float bloom=pow(max(0.,dot(r,normalize(vec3(-.61,.72,.44)))),9.);
        float rim=pow(max(0.,dot(n,normalize(vec3(.42,.57,-.65)))),3.);
        c+=spec*(box*.48+bloom*.61+edge*.49)*finish;
        c+=vec3(.41,.54,1.)*fres*(.36+finish*.57)+vec3(.78,.91,1.)*rim;
        c+=vec3(1.,.58,.9)*pow(max(0.,dot(n,normalize(vec3(-.84,.17,-.29)))),6.)*.39;
        if(finish>1.){
          float h=r.y+.29*r.x+.07*sin(r.x*7.);
          vec3 silver=mix(vec3(.095,.07,.2),vec3(.84,.84,.99),smoothstep(-.2,.75,h));
          silver+=vec3(.7,.65,.8)*(strip(h,-.28,.06,.12)+strip(h,.4,.085,.07));
          silver+=vec3(.32,.31,.43)*strip(h,-.68,.06,.27);
          c=mix(c,silver+fres*.45,.87);
        }
        gl_FragColor=vec4(c,1.);
      }`
  });
  materials.set(key,material);
  return material;
}
const violet=coat('#9251ff',.48),violetDeep=coat('#6b30fc',.75), iris=coat('#403064',.46),
  lime=coat('#c3ff37',.55), black=coat('#121023',.24),chrome=coat('#e5ddff',1.32),
  ivory=coat('#fffaff',.47),pink=coat('#ff3974',.68), coral=coat('#ff85bc',.47),
  mint=coat('#77eff6',.56), lilac=coat('#c8b2ff',.58);
function place(root,item,x=0,y=0,z=0) {
  root.add(item); item.position.set(x,y,z); return item;
}
const group=(parent,...p)=>place(parent,new T.Group(),...p);
const mesh=(root,g,m,...p)=>place(root,new T.Mesh(g,m),...p);
const box=(root,w,h,d,b,m,...p)=>mesh(root,new RoundedBoxGeometry(w,h,d,4,b),m,...p);
function ball(root,r,m,...p){return mesh(root,new T.SphereGeometry(r,32,24),m,...p)}
function disc(root,r,h,m,...p) {
  const profile=[new T.Vector2(0,-h/2)];
  const bevel=Math.min(r*.22,h*.42);
  for(const side of [-1,1])for(let i=0;i<=9;i++){
    const a=(side<0?i-9:i)*pi/18;
    profile.push(new T.Vector2(r-bevel+Math.cos(a)*bevel,side*(h/2-bevel)+Math.sin(a)*bevel));
  }
  profile.push(new T.Vector2(0,h/2));
  const item=mesh(root,new T.LatheGeometry(profile,64),m,...p);
  item.rotation.x=pi/2;
  return item;
}
function tube(root,points,r,m,closed=false){
  const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)),closed);
  return mesh(root,new T.TubeGeometry(curve,Math.max(20,points.length*2),r,12,closed),m);
}
function shape(root,path,d,b,m,...p){
  return mesh(root,new T.ExtrudeGeometry(path,{depth:d,bevelEnabled:true,bevelThickness:b,bevelSize:b,bevelSegments:6,curveSegments:18}),m,...p);
}
function arrow(root,len,w,m){
  const s=group(root);
  box(s,len,w,w,w*.46,m).rotation.z=pi/4;
  const end=len*.332;
  box(s,end*1.38,w,w,w*.46,m,end*.36,end,0);
  box(s,w,end*1.38,w,w*.46,m,end,end*.36,0);
  return s;
}
// A continuous inflated star with a circular center and five soft tips.
function plush(){
  const geo=new T.BufferGeometry(),v=[],indices=[],steps=140,rows=66;
  for(let j=0;j<=rows;j++){
    const a=pi*j/rows, k=Math.sin(a), z=Math.cos(a);
    for(let i=0;i<steps;i++){
      const t=i*tau/steps;
      const edge=(.235*Math.cos(t*5)+.025*Math.cos(t*10));
      const r=k*(1.334+edge*k**2.8);
      v.push(Math.sin(t)*r,Math.cos(t)*r,z*(.91+.13*edge*k**3));
      const n=j*steps+i, next=j*steps+(i+1)%steps;
      if(j>0)indices.push(n-steps,next-steps,n,n,next-steps,next);
    }
  }
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.setIndex(indices);geo.computeVertexNormals();
  return geo;
}
function phones(root) {
  const band=group(root,0,.06,-.09);
  for(const [radius,tint,wire,depth] of [[1.62,black,.138,0],[1.735,chrome,.103,.038],[1.72,lilac,.096,-.1]]){
    const rail=[];
    for(let i=0;i<=60;i++){
      const t=pi*(i/60);
      rail.push([radius*Math.cos(t),radius*1.075*Math.sin(t),depth]);
    }
    tube(band,rail,wire,tint);
  }
  for(const side of [-1,1]){
    const cup=group(root,side*1.39,.005,.12);
    cup.rotation.set(-.06,side*1.21,side*-.125,'ZXY');
    disc(cup,.582,.29,black,0,0,-.12);
    disc(cup,.602,.12,iris);
    disc(cup,.622,.069,chrome,0,0,.075);
    disc(cup,.593,.252,violetDeep,0,0,.182);
    disc(cup,.521,.081,chrome,0,0,.323);
    disc(cup,.481,.089,lime,0,0,.367);
    arrow(group(cup,0,0,.421),.53,.083,black);
    box(cup,.22,.38,.15,.06,chrome,0,.62,.145);
    box(cup,.27,.22,.21,.066,black,0,.77,.135);
    disc(cup,.057,.028,lime,0,.758,.247);
  }
}
function heart(root) {
  const s=new T.Shape();
  s.moveTo(0,.29);
  s.bezierCurveTo(-.31,.79,-1.29,.12,0,-.71);
  s.bezierCurveTo(1.29,.12,.31,.79,0,.29);
  s.closePath();
  return shape(root,s,.14,.115,pink,0,0,-.08);
}
function shine(root,size,m) {
  const s=new T.Shape();
  s.moveTo(0,1);
  s.quadraticCurveTo(.11,.1,.75,0);s.quadraticCurveTo(.11,-.1,0,-1);
  s.quadraticCurveTo(-.11,-.1,-.75,0);s.quadraticCurveTo(-.11,.1,0,1);
  const star=shape(root,s,.08,.057,m);
  star.scale.setScalar(size);return star;
}
function chat(root){
  box(root,1.21,.94,.47,.23,lime);
  const path=new T.Shape();
  path.moveTo(-.36,-.22);path.lineTo(-.41,-.64);path.lineTo(.12,-.24);path.closePath();
  shape(root,path,.135,.068,lime,0,0,-.065);
  for(const x of [-.295,0,.295])ball(root,.087,black,x,.015,.23);
}
function player(root){
  box(root,1.12,.855,.38,.183,ivory);
  const path=new T.Shape();
  path.moveTo(-.117,.212);path.lineTo(.22,0);path.lineTo(-.117,-.212);path.closePath();
  shape(root,path,.043,.058,violetDeep,0,0,.197);
}
function check(root){
  disc(root,.54,.25,lime);
  tube(root,[[-.235,0,.14],[-.128,-.134,.14],[-.07,-.176,.14],[.006,-.11,.14],[.261,.18,.14]],.065,black);
}
function chart(root){
  const items=[];
  const base=group(root,0,-1.25);
  box(base,4.1,.15,1.5,.072,chrome,.03,-.05,0);
  box(base,4.02,.26,1.43,.11,iris,.03,-.17,0);
  const heights=[.84,1.47,1.03,2.04,2.71];
  heights.forEach((h,i)=>{
    const bar=group(base,(i-2)*.74,.043,0);
    box(bar,.595,h,.81,.124,[lilac,violet,lilac,violetDeep,lime][i],0,h/2,0);
    box(bar,.32,.047,.041,.02,i===4?iris:ivory,0,h-.21,.405);
    items.push(bar);
  });
  const line=group(root,-.05,-.26,.68);
  const trail=[[-1.89,-.48,0],[-.82,.14,0],[-.46,.18,0],[.04,.02,0],[.59,.28,0],[1.67,1.56,0]];
  tube(line,trail,.074,ivory);
  for(const [x,y] of [[-.73,.145],[.07,.035],[.79,.515]])ball(line,.133,ivory,x,y,0);
  box(line,.57,.14,.15,.067,ivory,1.47,1.53).rotation.z=.06;
  box(line,.14,.58,.15,.067,ivory,1.674,1.328).rotation.z=.06;
  return items;
}
function calendar(root){
  box(root,3.69,3.05,.42,.21,violetDeep,0,0,-.21);
  box(root,3.57,2.86,.35,.164,ivory,0,-.044,.04);
  box(root,3.6,.772,.38,.153,violet,0,1.096,.125);
  for(const x of [-1.13,-.39,.39,1.13]){
    disc(root,.173,.086,iris,x,1.1,.32);
    const loop=mesh(root,new T.TorusGeometry(.31,.089,15,38),chrome,x,1.41,.066);
    loop.rotation.y=pi/2;
  }
  const tiles=[];
  for(let row=0;row<3;row++)for(let col=0;col<5;col++){
    const idx=row*5+col;
    const m=[2,5,8,11].includes(idx)?violetDeep:idx===6?pink:idx===13?lime:lilac;
    const tile=group(root,(col-2)*.637,.27-row*.61,.243);
    box(tile,.504,.462,.108,.054,m);
    if(m===violetDeep||m===pink){
      box(tile,.255,.039,.039,.015,ivory,0,.05,.072);
      box(tile,.16,.039,.039,.015,ivory,-.047,-.052,.072);
    }
    tiles.push(tile);
  }
  return tiles;
}
export function illustration(scene){
  const turntable=group(scene),mimo=group(turntable),stats=group(turntable),plan=group(turntable);
  mesh(mimo,plush(),violet);
  phones(mimo);
  const eyes=[];
  for(const side of [-1,1]){
    const eye=group(mimo,.381*side,.038,.881);
    eye.rotation.y=side*.205;
    ball(eye,1,black).scale.set(.123,.257,.094);
    ball(eye,.035,ivory,-.038,.105,.088);
    eyes.push(eye);
    const cheek=ball(mimo,.099,coral,side*.68,-.181,.759);
    cheek.scale.set(1.38,.61,.55);
    cheek.rotation.y=side*.36;
  }
  tube(mimo,[[-.172,-.194,.887],[-.105,-.273,.87],[0,-.3,.859],[.105,-.273,.87],[.172,-.194,.887]],.034,black);
  const bars=chart(stats), tiles=calendar(plan);
  const reactions=[heart,player,chat,check].map(draw=>{const obj=group(scene);draw(obj);return obj;});
  const stars=[[.264,chrome],[.22,ivory],[.14,violet],[.134,lime],[.16,chrome]].map(([s,m])=>shine(scene,s,m));
  const beads=Array.from({length:12},(_,i)=>ball(scene,.044+(i%4)*.017,[violetDeep,chrome,ivory,lime][i%4]));
  const rings=group(scene);
  for(let j=0;j<2;j++){
    const pts=[];
    for(let i=0;i<98;i++){
      const a=tau*i/98;pts.push([3.17*Math.cos(a),1.51*Math.sin(a),1.5*Math.sin(a)]);
    }
    const ring=tube(rings,pts,.006,new T.MeshBasicMaterial({color:0xa581fa,transparent:true,opacity:.44,depthWrite:false}),true);
    ring.rotation.z=j===0?.39:-.47;ring.rotation.x=j===0?.37:.1;
  }
  return {turntable,mimo,stats,plan,bars,tiles,eyes,reactions,stars,beads,rings};
}

// One continuous camera track. Each stop is a physical arrangement in world space.
export function journey(scene,camera,art) {
  const {turntable,mimo,stats,plan,eyes,bars,tiles,reactions,rings,stars,beads}=art;
  const stops=Array.from({length:11},()=>group(scene));
  const torus=(parent,r,t,m,...xyz)=>mesh(parent,new T.TorusGeometry(r,t,12,80),m,...xyz);
  const label=(parent,text,w,h,ink,...xyz)=>{
    const canvas=document.createElement('canvas');
    canvas.width=512;canvas.height=256;
    const c=canvas.getContext('2d');
    c.fillStyle=ink;c.font='900 168px Arial';c.textAlign='center';c.textBaseline='middle';
    c.fillText(text,256,138,480);
    const texture=new T.CanvasTexture(canvas);
    texture.colorSpace=T.SRGBColorSpace;
    return mesh(parent,new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}),...xyz);
  };
  const tick=[];
  const satellites=group(stops[1]);
  const hub=stops[1];
  disc(hub,1.01,.57,violetDeep);
  disc(hub,.79,.15,lime,0,0,.3);
  label(hub,'↗',1.85,1.76,'#1e102e',0,0,.39);
  torus(hub,1.22,.04,chrome);
  const networks=['IG','in','f','YT','♪'].map((name,i)=>{
    const obj=group(satellites);
    box(obj,1.2,1.2,.48,.24,[pink,coat('#297cff'),coat('#4264ff'),coat('#ff304d'),black][i]);
    label(obj,name,1.7,1.25,'white',0,0,.25);
    tube(obj,[[0,0,-.3],[0,0,-.8],[0,0,-1]],.025,chrome);
    return obj;
  });
  torus(hub,1.94,.024,chrome).rotation.x=.48;
  tick[1]=t=>networks.forEach((o,i)=>{
    const a=tau*i/5+.35+.13*Math.sin(t*.6);
    o.position.set(Math.cos(a)*1.98,Math.sin(a)*1.72,Math.sin(a)*.91);
    o.rotation.set(.09,-.27*Math.cos(a),.1*Math.sin(a+t));
  });
  stats.visible=plan.visible=true;
  stops[2].add(stats);
  stats.rotation.set(.24,-.38,-.09);
  tick[2]=(t,phase)=>bars.forEach((o,i)=>o.scale.y=.15+.85*Math.min(1,phase*1.9-i*.09)+.045*Math.sin(2*t+i));
  const conversation=stops[3];
  const bubbles=[0,1].map(i=>{
    const g=group(conversation,i?1.14:-1.1,i?-.97:1.1,.46);
    box(g,2.23,.86,.31,.15,i?lime:ivory);
    for(let j=0;j<3;j++)ball(g,.115,i?iris:violetDeep,(j-1)*.46,0,.16);
    g.rotation.z=i?.13:-.13;return g;
  });
  tick[3]=t=>bubbles.forEach((g,i)=>g.children.slice(1).forEach((b,j)=>b.position.y=.1*Math.sin(t*4-j*1.2+i)));
  const movie=stops[4];
  box(movie,3.75,2.42,.56,.23,iris,0,-.28);
  box(movie,3.51,2.17,.13,.06,violet,0,-.28,.29);
  const play=group(movie,0,-.18,.47);player(play);play.scale.setScalar(1.28);
  box(movie,3,.084,.07,.03,lilac,0,-1.08,.39);
  const scrub=ball(movie,.12,lime,0,-1.08,.46);
  const hinge=group(movie,-1.83,1,.09);
  box(hinge,3.75,.55,.47,.095,black,1.83);
  for(let i=0;i<6;i++)box(hinge,.29,.5,.07,.03,ivory,.28+i*.61,0,.24).rotation.z=-.45;
  movie.rotation.set(.12,-.34,-.13);
  tick[4]=(t,phase)=>{hinge.rotation.z=.18+.15*Math.sin(t*2)+.5*(1-phase);scrub.position.x=1.36*Math.sin(t*.9);};
  stops[5].add(plan);plan.rotation.set(.16,.34,-.13);
  tick[5]=t=>tiles.forEach((o,i)=>o.position.z=.253+.18*Math.max(0,Math.sin(t*2.2-i*.89))**4);
  const people=[violet,lime,coral].map((m,i)=>{
    const g=group(stops[6],(i-1)*1.46,i===1?.25:-.2,i===1?.65:-.52);
    box(g,1.8,2.38,.25,.12,m);
    ball(g,.45,i===1?iris:ivory,0,.34,.17);
    ball(g,.69,i===1?iris:ivory,0,-.53,.14).scale.set(1,.53,.3);
    box(g,.82,.08,.1,.04,chrome,0,.97,.1);
    g.rotation.y=(1-i)*.38;return g;
  });
  tick[6]=(t,phase)=>people.forEach((g,i)=>{g.position.y=(i===1?.25:-.2)+.13*Math.sin(t*1.3+i*2);g.rotation.z=(1-i)*(.21+.48*(1-phase));});
  const lab=stops[7];
  const page=group(lab,-.31,.05,-.18);
  box(page,2.55,3.3,.35,.17,ivory);
  for(let i=0;i<6;i++)box(page,i%3===2?1.1:1.9,.12,.11,.055,i%3===0?violet:iris,i%3===2?-.4:0,1.04-.41*i,.16);
  page.rotation.set(.1,-.35,-.13);
  const lens=group(lab,.66,.22,.67);
  torus(lens,.85,.14,chrome);torus(lens,.73,.074,lime);
  box(lens,.33,1.55,.36,.16,violetDeep,0,-1.56).rotation.z=.01;
  lens.rotation.set(.1,.2,.7);
  tick[7]=t=>{lens.position.x=.5+.54*Math.sin(t*.92);lens.position.y=.07+.38*Math.cos(t*1.3);};
  const cards=[lilac,violetDeep,lime].map((m,i)=>{
    const g=group(stops[8]);
    box(g,2.91,1.96,.18,.09,m);
    box(g,.5,.36,.06,.03,chrome,-.94,.42,.12);
    label(g,['$0','$9','$19'][i],1.92,1,i===1?'white':'#24163d',.48,-.31,.11);
    for(let j=0;j<2;j++)disc(g,.18,.05,j?pink:ivory,.85+.21*j,.48,.12);
    return g;
  });
  let quietFrame=false;
  tick[8]=(t,phase,choice)=>{
    const focus=choice;
    cards.forEach((o,i)=>{
      const d=i-focus;
      const side=d===0?0:(d===1||d===-2?1:-1);
      const k=quietFrame?1:.19;
      o.position.lerp(new T.Vector3(side*.85,side*.92+.08*Math.sin(t+i),side===0?.77:-.53),k);
      o.rotation.set(.19,-.28,side*.35+.08);
    });
  };
  const ask=group(stops[9]);chat(ask);ask.scale.setScalar(2.34);ask.rotation.set(.1,.32,.14);
  const question=group(ask,.53,.61,.16);
  disc(question,.39,.15,violetDeep);
  label(question,'?',.94,.7,'white',0,0,.086);
  tick[9]=t=>question.position.y=.63+.08*Math.sin(1.8*t);
  const finish=stops[10];
  for(let i=0;i<3;i++)torus(finish,1.84+.31*i,.075-i*.017,[lime,chrome,violet][i],0,0,-.8-i*.25);
  tick[10]=t=>finish.children.forEach((o,i)=>o.rotation.set(.43*Math.sin(t*.61+i),.5*Math.cos(t*.65+i),t*.29));
  const gates=Array.from({length:10},(_,i)=>{
    const g=group(scene,0,0,-i*10-1.8);
    torus(g,3.62,.052,chrome);
    torus(g,3.85,.11,[violet,lime,coral][i%3]);
    return g;
  });
  // The camera passes through a different ring between each pair of rooms.
  return function travel({trip:p,t,x,y,spin,tilt,burst,quiet,choice=1}){
    quietFrame=quiet;
    const portrait=matchMedia('(max-width:760px),(max-aspect-ratio:4/5)').matches&&!matchMedia('(max-height:550px) and (min-aspect-ratio:6/5)').matches;
    camera.fov=36;
    camera.position.set(0,0,10-p*10);
    camera.updateProjectionMatrix();
    const aspect=camera.aspect;
    const size=portrait?Math.min(.61,aspect*.94):Math.min(1.13,aspect*.519);
    const offset=portrait?0:aspect*1.48;
    const lift=portrait?1.28:0;
    const closest=Math.round(p);
    const move=quiet?0:Math.sin(t*1.18)*.074;
    const jump=Math.sin(burst*pi);
    const side=i=>i%2?-1:1;
    const mount=(item,i)=>{
      const d=i-p, s=side(i);
      const leave=Math.max(0,-d);
      const near=Math.max(0,1-Math.abs(d)*1.48);
      item.visible=d>-.72&&d<.92;
      if(!item.visible)return;
      item.position.set(s*(offset*near+leave*leave*11)+x*.15,lift*near+move-3*leave*leave,-i*10);
      item.rotation.set(.06+y*.26+tilt+d*.36,spin+.32*x+d*1.78,.26*d+.24*move,'ZXY');
      item.scale.setScalar(size*(1+.1*jump)*Math.min(1,near*2.9+.012));
      if(item!==turntable)tick[i]?.(t,Math.max(.3,near),choice);
    };
    stops.forEach(mount);
    const heroIndex=p<1.5?0:p<6?3:10;
    mount(turntable,heroIndex);
    mimo.scale.setScalar(heroIndex===3 ? .78 : 1);
    mimo.rotation.set(-.1,side(heroIndex)*-.39,-.13-jump*.19);
    eyes.forEach(e=>e.scale.y=quiet?1:1-.95*Math.max(0,Math.cos(1.65*t+2))**120);
    gates.forEach((g,i)=>{
      const d=i+.5-p;
      g.visible=Math.abs(d)<.42;

      g.rotation.set(.28*Math.cos(i),.19*Math.sin(i),t*.22);
      g.scale.setScalar(1.7-1.24*Math.max(0,1-Math.abs(d)*2.4));
    });
    const container=stops[closest];
    const layer=closest===0||closest===10?turntable:container;
    const intensity=Math.max(0,1-Math.abs(p-closest)*2);
    rings.visible=closest!==10;
    rings.position.copy(layer.position);rings.scale.setScalar(size*intensity);
    rings.rotation.set(.13,move,.38*p+.1*t);
    const placeAround=(o,i,n,r,depth)=>{
      const a=i*tau/n+.58+.12*Math.sin(t*.78)+p*.87;
      o.position.copy(layer.position);
      o.position.x+=Math.cos(a)*r*size;
      o.position.y+=Math.sin(a)*r*.81*size;
      o.position.z+=Math.sin(a*2+t*.48)*depth*size;
      o.rotation.set(.16,.42*Math.sin(i+t)+p*pi*2,.21*Math.cos(a+t));
    };
    reactions.forEach((o,i)=>{
      placeAround(o,i,4,2.53,.94);
      o.scale.setScalar((closest===0||closest===10 ? .79 : .42)*size*intensity);
      o.visible=closest!==1;
    });
    [...stars,...beads].forEach((o,i)=>{
      placeAround(o,i,17,2.67+(i%4)*.26,1.5);
      if(!o.userData.base)o.userData.base=o.scale.x;
      o.scale.setScalar(o.userData.base*size*intensity);
    });
  };
}

export {group,box,mesh,ball,disc,tube,arrow,coat,chart,calendar,player,chat,heart,check,shine};
