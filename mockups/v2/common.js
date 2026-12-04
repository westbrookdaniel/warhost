const GLY={
coin:["..oooo..",".oghhgo.","oghhhggo","oghggggo","ogggggdo","oggggddo",".oddddo.","..oooo.."],
crown:["........","o.o..o.o","ohohhoho","ohhhhhho","ohhhhhho","oddddddo","oooooooo","........"],
horn:["........","......oo",".....oho","oooooohho","ohhhhhhho","oddddddo",".oooooo.","........"],
skull:["..oooo..",".ohhhho.","ohhhhhho","ohoohooho","ohhhhhho",".ohhhho.","..ohoho.","..oooo.."],
drum:["........",".oooooo.","ohhhhhho","oddddddo","ohohohoho","ohohohoho","oddddddo",".oooooo."],
shrine:["...oo...","..ohho..","..ohho..",".oohhoo.","..oddo..","..oddo..",".oddddo.","oooooooo"],
};
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;
 return `rgb(${Math.min(255,r*f)|0},${Math.min(255,g*f)|0},${Math.min(255,b*f)|0})`}
function glyphCanvas(name,col){const p=GLY[name],c=document.createElement('canvas');c.width=8;c.height=8;const x=c.getContext('2d');
 p.forEach((row,y)=>[...row].slice(0,8).forEach((ch,i)=>{x.fillStyle=ch==='o'?'#14110f':ch==='h'?col:ch==='g'?shade(col,.85):ch==='d'?shade(col,.6):null;if(x.fillStyle&&ch!=='.')x.fillRect(i,y,1,1)}));
 c.style.cssText='width:8px;height:8px;vertical-align:-1px;display:inline-block';return c}
function glyphs(){document.querySelectorAll('i.g').forEach(el=>{el.replaceWith(glyphCanvas(el.dataset.g,el.dataset.c||'#f0c766'))})}
function dotEllipse(x,cx,cy,rx,ry,col){x.fillStyle=col;for(let a=0;a<Math.PI*2;a+=Math.PI/36){if(((a/(Math.PI/36))|0)%2)continue;x.fillRect(Math.round(cx+Math.cos(a)*rx),Math.round(cy+Math.sin(a)*ry),1,1)}}
function cursorFlag(x,px,py,col){x.fillStyle='#14110f';x.fillRect(px-1,py-12,3,15);x.fillStyle='#eadfc6';x.fillRect(px,py-11,1,13);
 x.fillStyle='#14110f';x.fillRect(px+1,py-12,8,7);x.fillStyle=col;x.fillRect(px+1,py-11,7,5);x.fillStyle=shade(col,.7);x.fillRect(px+1,py-7,7,1)}
function ghostMinimap(x){x.save();x.translate(1,1);x.globalAlpha=.9;ghostLines(x,'#14110f');x.restore();ghostLines(x,null)}
function ghostLines(x,ink){const W=96,H=54,cx=48,cy=27;x.strokeStyle=ink||'#eadfc6';x.fillStyle=ink||'#eadfc6';x.lineWidth=1;
 x.beginPath();x.ellipse(cx,cy,44,25,0,0,7);x.stroke();
 x.globalAlpha=.6;x.beginPath();x.ellipse(cx,cy,24,13,0,0,7);x.stroke();x.globalAlpha=1;
 for(let i=0;i<5;i++){const a=i/5*Math.PI*2-Math.PI/2+Math.PI/5;x.fillRect(Math.round(cx+Math.cos(a)*44),Math.round(cy+Math.sin(a)*25),2,1);
  const b=i/5*Math.PI*2-Math.PI/2;x.fillRect(Math.round(cx+Math.cos(b)*24),Math.round(cy+Math.sin(b)*13),1,1)}
 x.fillRect(cx-1,cy-1,3,3);
 const cols=['#f0c766','#86a9db','#ec6960','#cfb887','#86a9db','#ec6960','#9c691d','#4c71b5','#ba4147','#e5e0c9','#596f69','#c46c33','#f0c766'];
 for(let i=0;i<20;i++){const a=i/20*Math.PI*2-Math.PI/2+0.16;x.fillStyle=ink||(i===14?'#f0c766':cols[i%13]);x.fillRect(Math.round(cx+Math.cos(a)*38)-1,Math.round(cy+Math.sin(a)*21)-1,2,2)}
 // camera corner ticks
 x.fillStyle=ink||'#f0c766';const [vx,vy,vw,vh]=[34,34,16,9];[[vx,vy,1,1],[vx+vw,vy,-1,1],[vx,vy+vh,1,-1],[vx+vw,vy+vh,-1,-1]].forEach(([a,b,sx,sy])=>{x.fillRect(a,b,2*sx||1,1);x.fillRect(a,b,1,2*sy||1)});
 // blight dither ring
 x.fillStyle=ink||'#ec6960';for(let a=0;a<Math.PI*2;a+=0.09)x.fillRect(Math.round(cx+Math.cos(a)*46),Math.round(cy+Math.sin(a)*26.5),1,1)}
function muster(root,list){const pitch=36;root.innerHTML='<div style="position:absolute;left:0;right:0;top:29px;height:1px;background:#14110f"></div>';
 list.forEach(([u,cost,fill],i)=>{const d=document.createElement('div');d.style.cssText=`position:absolute;left:${i*pitch}px;top:0;width:${pitch}px;height:40px`;
  const img=`../v2/bust-${u}.png`;
  const ok=fill>=1;
  d.innerHTML=`<div class="t dim c" style="left:0;right:0;top:0">${i+1}</div>
   <div style="position:absolute;left:0;right:0;bottom:11px;height:22px;display:flex;justify-content:center;align-items:flex-end">
    <div style="position:relative;line-height:0"><img src="${img}" style="${ok?'':'filter:grayscale(1) brightness(.55)'}">
    ${ok?'':`<img src="${img}" style="position:absolute;left:0;bottom:0;clip-path:inset(${(1-fill)*100}% 0 0 0)">`}</div></div>
   <div class="t c ${ok?'gold':'dim'}" style="left:0;right:0;top:31px">${cost}</div>`;root.appendChild(d)})}
function pips(root,list){root.style.display='flex';root.style.gap='1px';list.forEach(k=>{const p=document.createElement('div');
 const col=k==='gold'?'#f0c766':k==='white'?'#eadfc6':k==='grey'?'#85868d':'transparent';
 p.style.cssText=`width:5px;height:5px;border:1px solid #14110f;background:${col};${k?'':'box-shadow:inset 0 0 0 1px #eadfc6'}`;root.appendChild(p)})}
const GRID=["H K K K K K H","K V M S M V K","K M R R R M K","K S R C R S K","K M R R R M K","K V M S M V K","H K K K K K H"].map(r=>r.split(' '));
// owner per cell (keeps + some shrine/mine control); 'Y' = you (gold)
const OWN={"0,3":"Y","1,3":"Y","1,2":"Y","0,1":"#86a9db","0,2":"#4c71b5","0,4":"#ec6960","0,5":"#c46c33","1,6":"#596f69","2,6":"#e5e0c9","3,6":"#9c691d",
 "4,6":"#86a9db","5,6":"#ba4147","6,5":"#cfb887","6,4":"#4c71b5","6,3":"#ec6960","6,2":"#596f69","6,1":"#c46c33","5,0":"#e5e0c9","4,0":"#9c691d","3,0":"#ba4147","2,0":"#cfb887","1,0":"#86a9db",
 "1,4":"#ec6960","3,5":"#cfb887","2,3":"Y"};
function gridMinimap(x,opt={}){const cw=opt.cw||11,ch=opt.ch||6,g=opt.g??1,cur=opt.cur||[2,3],fights=opt.fights||[[2,3],[1,4]],mine=opt.mine||[[2,3],[1,2],[2,2]];
 x.clearRect(0,0,99,99);
 for(let r=0;r<7;r++)for(let c=0;c<7;c++){const k=GRID[r][c],X=c*(cw+g)+1,Y=r*(ch+g)+1;const o=OWN[r+','+c];
  x.fillStyle='#14110f';x.fillRect(X-1,Y-1,cw+2,ch+2);
  x.fillStyle=o==='Y'?'#9c691d':o?o:(k==='H'?'#5c5d39':k==='C'?'#6b6236':'#3a3a2a');if(o&&o!=='Y'){x.globalAlpha=.55}x.fillRect(X,Y,cw,ch);x.globalAlpha=1;
  // glyph marks
  x.fillStyle='#eadfc6';
  if(k==='S'){x.fillRect(X+5,Y+1,1,4);x.fillRect(X+4,Y+4,3,1)}
  if(k==='C'){x.fillStyle='#f0c766';x.fillRect(X+2,Y+1,1,2);x.fillRect(X+4,Y+1,1,2);x.fillRect(X+6,Y+1,1,2);x.fillRect(X+2,Y+3,5,1)}
  if(k==='M'){x.fillStyle='#14110f';x.fillRect(X+4,Y+2,3,2)}
  if(k==='K'){x.fillStyle='#14110f';x.fillRect(X+4,Y+1,3,4);x.fillStyle=o==='Y'?'#f0c766':'#a7a6aa';x.fillRect(X+5,Y+1,1,1)}
 }
 fights.forEach(([r,c])=>{const X=c*(cw+g)+1,Y=r*(ch+g)+1;x.fillStyle='#ec6960';x.fillRect(X+9,Y,2,2)});
 mine.forEach(([r,c],i)=>{const X=c*(cw+g)+1,Y=r*(ch+g)+1;x.fillStyle='#f0c766';x.fillRect(X+1+i%2,Y+3,1,1)});
 const [cr,cc]=cur;const X=cc*(cw+g)+1,Y=cr*(ch+g)+1;x.strokeStyle='#eadfc6';x.lineWidth=1;x.strokeRect(X-1.5,Y-1.5,cw+3,ch+3);
}
function chevron(x,px,py,dir,col,icon){ // dir: 'w','e','n','s'
 x.fillStyle='#14110f';const s=dir==='w'?-1:1;
 for(let i=0;i<4;i++){x.fillRect(px+s*i-1,py-4+i-1,3,3);x.fillRect(px+s*i-1,py+4-i-1,3,3)}
 x.fillStyle=col;for(let i=0;i<4;i++){x.fillRect(px+s*i,py-4+i,1,1);x.fillRect(px+s*i,py+4-i,1,1)}
}
