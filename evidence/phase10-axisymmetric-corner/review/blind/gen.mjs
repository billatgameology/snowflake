import fs from 'fs';
function build(name, W, H, heights, note){
  const filled=(i,j)=>{
    if(j<0) j=-1-j;           // floor mirror z=0
    if(i<0) i=-1-i;           // axis mirror
    if(i>=W||j>=H) return false;
    return j<heights[i];
  };
  const cells=[];
  for(let i=0;i<W;i++)for(let j=0;j<H;j++) if(filled(i,j)) cells.push([i,j]);
  const fr=(i,j)=>filled(i,j);
  const out=[];
  for(let i=0;i<W;i++)for(let j=0;j<H;j++){
    if(fr(i,j)) continue;
    // faces: axis & floor are not faces => use real-cell checks only
    const below=j-1>=0&&fr(i,j-1), above=fr(i,j+1);
    const inw=i-1>=0&&fr(i-1,j), outw=fr(i+1,j);
    const nz=(below?1:0)+(above?1:0), nr=(inw?1:0)+(outw?1:0);
    if(nz+nr===0) continue;
    let cls;
    if(nz>=1&&nr>=1) cls='kink';
    else if(nz===2||nr===2) cls='concave';
    else if(nz===1) cls=below?'basal-up':'basal-down';
    else cls=inw?'prism-out':'prism-in';
    // window F
    let sx=0,sy=0,n=0,cnt=0;
    for(let di=-3;di<=3;di++)for(let dj=-3;dj<=3;dj++){
      if(di*di+dj*dj>9) continue; cnt++;
      if(fr(i+di,j+dj)){sx+=i+di+.5;sy+=j+dj+.5;n++;}
    }
    const px=i+.5,py=j+.5; let F=1;
    if(n>0){const dx=px-sx/n,dy=py-sy/n,L=Math.hypot(dx,dy); if(L>1e-12)F=Math.abs(dx)/L+Math.abs(dy)/L;}
    const facing=cls.startsWith('basal')?'basal':cls.startsWith('prism')?'prism':null;
    const mk=(corner)=> facing?{law:facing,F:'1'}:{law:corner,F:'window'};
    out.push({i,j,class:cls,windowF:+F.toFixed(6),nFilledInWindow:n,windowCells:cnt,
      cornerBasal:mk('basal'),allTop:mk('one')});
  }
  return {name,grid:{columns:W,rows:H,h:1},note,filled:cells,boundary:out};
}
const W=16,H=8;
const st=[4,4,4,3,3,3,2,2,2,1,1,1,0,0,0,0];
const slot=[6,6,6,6,6,6,4,6,6,6,6,6,0,0,0,0];
const res={shapes:[build('staircase',W,H,st,'heights per column i=0..11 = 4,4,4,3,3,3,2,2,2,1,1,1; z=0 mirror plane; axis at r=0'),
 build('slot',W,H,slot,'flat height 6 for i=0..11, annular groove at i=6 with filled j=0..3 only (cells (6,4),(6,5) empty)')]};
fs.writeFileSync('shapes.json',JSON.stringify(res,null,1));
for(const s of res.shapes){console.log(s.name);for(const b of s.boundary)console.log(b.i,b.j,b.class,b.windowF,b.nFilledInWindow,b.cornerBasal.law+'/'+b.cornerBasal.F,b.allTop.law+'/'+b.allTop.F);}
