/* Text-table extraction only. No PDF content is uploaded. */
(function(root){
  function parsePage(items,pageNumber) {
    const parts=items.filter(i=>typeof i.str==='string' && i.str.trim() && i.transform).map(i=>({text:i.str.trim(),x:i.transform[4],y:-i.transform[5],w:i.width||0,h:Math.abs(i.transform[3])||6}));
    const norm=s=>s.replace(/\s/g,'');
    const nameHeader=parts.find(p=>['이름','성명'].includes(norm(p.text)));
    if(!nameHeader)return [];
    const line=parts.filter(p=>Math.abs(p.y-nameHeader.y)<Math.max(2,nameHeader.h*.5)).sort((a,b)=>a.x-b.x);
    const find=names=>line.find(p=>names.some(n=>norm(p.text)===n));
    const columns=[find(['연번','순번']),find(['지역']),nameHeader,find(['구분']),find(['전문분야']),find(['직장명','소속']),find(['직위','직위(직급)','직급']),find(['휴대번호','휴대전화','연락처']),find(['이메일']),find(['연락우선순위','우선순위']),find(['참석여부']),find(['발신일시'])];
    if(columns.some(c=>!c))return [];
    const centers=columns.map(c=>c.x+c.w/2);
    // Some PDFs split parentheses into separate text items.
    const titleParts=line.filter(p=>p.x>=columns[6].x && p.x<columns[7].x);
    centers[6]=(columns[6].x+Math.max(...titleParts.map(p=>p.x+p.w)))/2;
    const edges=centers.slice(0,-1).map((x,i)=>(x+centers[i+1])/2);
    const anchors=parts.filter(p=>p.y>nameHeader.y+nameHeader.h*.6 && /^\d{1,3}$/.test(p.text) && p.x+p.w/2<edges[0]).sort((a,b)=>a.y-b.y);
    if(!anchors.length)return [];
    // Body cells are left aligned; wide expertise columns are not bounded by
    // the midpoint of their centered header. Infer repeated cell starts.
    const starts={};
    for(const n of [5,6,7]) {
      const counts=new Map();
      for(const p of parts.filter(p=>p.y>nameHeader.y && p.x>=centers[n-1] && p.x<=centers[n])) {
        const key=Math.round(p.x*2)/2;counts.set(key,(counts.get(key)||0)+1);
      }
      const best=[...counts].sort((a,b)=>b[1]-a[1] || Math.abs(a[0]-centers[n])-Math.abs(b[0]-centers[n]))[0];
      if(best && best[1]>=Math.min(3,anchors.length))starts[n]=best[0]-.75;
    }
    const gap=anchors.length>1?Math.min(...anchors.slice(1).map((p,i)=>p.y-anchors[i].y)):nameHeader.h*3;
    const join=arr=>{
      const sorted=arr.sort((a,b)=>a.y-b.y||a.x-b.x);let result='',prev=null;
      for(const p of sorted){if(prev && (Math.abs(p.y-prev.y)>p.h*.6 || p.x-(prev.x+prev.w)>p.h*.35))result+=' ';result+=p.text;prev=p;}return result.trim();
    };
    return anchors.map((anchor,index)=>{
      const top=anchor.y-anchor.h*.6,bottom=index+1<anchors.length?anchors[index+1].y-anchors[index+1].h*.6:anchor.y+gap*.8;
      const row=parts.filter(p=>p.y>=top && p.y<bottom);
      const cell=n=>join(row.filter(p=>{if(n===5||n===6){return p.x>=(starts[n]??edges[n-1]) && p.x<(starts[n+1]??edges[n]);}const x=p.x+p.w/2;return x>=edges[n-1] && x<edges[n];}));
      const result={sourceRow:anchor.text,page:pageNumber,name:cell(2).replace(/\s/g,''),org:cell(5),title:cell(6),phone:cell(7).replace(/\s/g,''),email:cell(8).replace(/\s/g,''),attendance:cell(10),priority:cell(9),_cells:[[edges[1],edges[2]],[starts[5]??edges[4],starts[6]??edges[5]],[starts[6]??edges[5],starts[7]??edges[6]]].map(([left,right])=>[left,-anchor.y-anchor.h*.15,right,-anchor.y+anchor.h*.9])};
      return result;
    }).filter(r=>r.name && r.name.length<=30);
  }
  function isYellow(r,g,b){return r>=170 && g>=150 && b<=150 && Math.min(r,g)-b>=65 && Math.abs(r-g)<100;}
  function markYellow(rows,ctx,viewport){
    for(const row of rows){
      row.confirmed=false;
      for(const cell of row._cells||[]){
        const rect=viewport.convertToViewportRectangle(cell);
        const left=Math.max(0,Math.floor(Math.min(rect[0],rect[2])+2)),top=Math.max(0,Math.floor(Math.min(rect[1],rect[3])));
        const right=Math.min(ctx.canvas.width,Math.ceil(Math.max(rect[0],rect[2])-2)),bottom=Math.min(ctx.canvas.height,Math.ceil(Math.max(rect[1],rect[3])));
        if(right<=left||bottom<=top)continue;
        const pixels=ctx.getImageData(left,top,right-left,bottom-top).data;let yellow=0;
        for(let i=0;i<pixels.length;i+=4)if(pixels[i+3]>200 && isYellow(pixels[i],pixels[i+1],pixels[i+2]))yellow++;
        if(yellow/(pixels.length/4)>=.25){row.confirmed=true;break;}
      }
      delete row._cells;
    }
    return rows;
  }
  const api={parsePage,markYellow,isYellow};if(typeof module!=='undefined'&&module.exports)module.exports=api;root.BipaRosterParser=api;
})(typeof globalThis!=='undefined'?globalThis:this);
