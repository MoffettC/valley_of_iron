// Men caught close to a burst come apart into dark pieces of kit and body (no blood): they arc out, land and stay.
function drawPieces(x,p){
 const s=p.a*LOOP/1000,sc=p.sc*1.2,R=i=>{const v=Math.sin((p.n+1)*91.7+i*47.3)*43758.5453;return v-Math.floor(v)};
 const KINDS=['torso','leg','leg','arm','hat','rifle','bit','bit'];
 KINDS.forEach((k,i)=>{const vx=(R(i)-.5)*(k=='torso'?70:125),vy=-(45+R(i+20)*(k=='torso'?70:120)),y0=-5-R(i+40)*5,off=(R(i+60)-.3)*7,
   land=(-vy+Math.sqrt(vy*vy+4*165*(off-y0)))/330,u=Math.min(s,land),px=p.x+vx*u,py=p.y+y0+vy*u+165*u*u,rot=(R(i+80)-.5)*22*u;
  x.save();x.translate(px,py);x.rotate(rot);x.scale(sc,sc);x.lineCap='round';x.lineJoin='round';
  const line=(pts,w,col)=>{x.strokeStyle=col;x.lineWidth=w;x.beginPath();pts.forEach((q,j)=>x[j?'lineTo':'moveTo'](q[0],q[1]));x.stroke()};
  if(k=='torso'){x.fillStyle='#3b4127';x.strokeStyle='#15180e';x.lineWidth=.8;x.beginPath();x.moveTo(-2,-2.4);x.lineTo(1.6,-2);x.lineTo(2.2,1.4);x.lineTo(.3,2.6);x.lineTo(-1.8,1.6);x.closePath();x.fill();x.stroke()}
  if(k=='leg'){line([[-2.6,0],[0,-.6],[2.4,.8]],2.2,'#15180e');line([[-2.6,0],[0,-.6],[2.4,.8]],1.3,'#4a4228')}
  if(k=='arm'){line([[-2,.4],[0,-.5],[2,.3]],1.6,'#15180e');line([[-2,.4],[0,-.5],[2,.3]],.9,'#3b4127')}
  if(k=='hat'){x.fillStyle='#6a7240';x.beginPath();x.moveTo(-2.7,1);x.lineTo(-1.4,-.8);x.lineTo(0,-1.3);x.lineTo(1.6,-.7);x.lineTo(2.8,1);x.fill()}
  if(k=='rifle'){line([[-4.5,0],[0,0]],1.4,'#4a2e16');line([[0,0],[5,0]],.7,'#17140f')}
  if(k=='bit'){x.fillStyle=['#2a2e1c','#3b4127','#4a3a24','#15180e'][i%4];x.fillRect(-.9,-.7,1.8,1.4)}
  x.restore()});
 // the puff of earth they are thrown up in
 if(s<.55){const sp=SP.tan[p.n%3],r=5+s*26;x.globalAlpha=.8*(1-s/.55);x.drawImage(sp,p.x-r,p.y-r*1.1-s*9,r*2,r*1.5);x.globalAlpha=1}
}
