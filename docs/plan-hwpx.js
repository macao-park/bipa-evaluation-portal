/* Native HWPX (OWPML) XML in a ZIP package; all generation stays in the browser. */
(function(root){
  const HP='http://www.hancom.co.kr/hwpml/2011/paragraph';
  function zip(files){
    const enc=new TextEncoder(),local=[],central=[];let offset=0;
    const crc=bytes=>{let n=0xffffffff;for(const b of bytes){n^=b;for(let i=0;i<8;i++)n=(n>>>1)^((n&1)?0xedb88320:0);}return (n^0xffffffff)>>>0;};
    const join=chunks=>{const out=new Uint8Array(chunks.reduce((n,a)=>n+a.length,0));let i=0;for(const a of chunks){out.set(a,i);i+=a.length;}return out;};
    for(const [path,text] of files){const name=enc.encode(path),data=enc.encode(text),sum=crc(data),head=new Uint8Array(30),v=new DataView(head.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,sum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,name.length,true);local.push(head,name,data);
      const c=new Uint8Array(46),w=new DataView(c.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint16(14,33,true);w.setUint32(16,sum,true);w.setUint32(20,data.length,true);w.setUint32(24,data.length,true);w.setUint16(28,name.length,true);w.setUint32(42,offset,true);central.push(c,name);offset+=head.length+name.length+data.length;
    }
    const cd=join(central),end=new Uint8Array(22),e=new DataView(end.buffer);e.setUint32(0,0x06054b50,true);e.setUint16(8,files.length,true);e.setUint16(10,files.length,true);e.setUint32(12,cd.length,true);e.setUint32(16,offset,true);return join([...local,cd,end]);
  }
  function generate(plan){
    const template=root.BipaHwpxTemplate;if(!template)throw new Error('HWPX 서식을 불러오지 못했습니다. 새로고침해주세요.');
    const parser=new DOMParser(),serializer=new XMLSerializer(),parts={...template.parts},styles=template.styles;
    const doc=parser.parseFromString(parts['Contents/section0.xml'],'application/xml'),sec=doc.documentElement;
    const find=(node,name)=>node.getElementsByTagNameNS(HP,name)[0];
    const first=sec.firstElementChild.cloneNode(true),tableTemplate=find(sec,'tbl').cloneNode(true),cellTemplate=find(tableTemplate,'tc').cloneNode(true);
    sec.replaceChildren(first);for(const n of [...first.getElementsByTagNameNS(HP,'linesegarray')])n.remove();
    let id=1000;const element=(name,attrs={})=>{const n=doc.createElementNS(HP,'hp:'+name);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,String(v));return n;};
    const text=value=>String(value??'').replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'');
    function paragraph(value,style='body'){const p=element('p',{id:id++,paraPrIDRef:0,styleIDRef:0,pageBreak:0,columnBreak:0,merged:0}),run=element('run',{charPrIDRef:styles[style]});text(value).split('\n').forEach((line,i)=>{const t=element('t');if(i)t.append(element('lineBreak'));t.append(doc.createTextNode(line));run.append(t);});p.append(run);return p;}
    for(const block of plan.blocks){
      if(block.type!=='table'){sec.append(paragraph(block.text,block.type==='h1'?'title':block.type==='h2'?'heading':'body'));continue;}
      const rows=[block.heads,...block.rows],cols=block.heads.length,width=48190,widths=Array(cols).fill(Math.floor(width/cols));widths[cols-1]+=width-widths.reduce((a,b)=>a+b,0);
      const tbl=tableTemplate.cloneNode(true);for(const row of [...tbl.children].filter(n=>n.localName==='tr'))row.remove();tbl.setAttribute('id',id++);tbl.setAttribute('rowCnt',rows.length);tbl.setAttribute('colCnt',cols);let totalHeight=0;
      rows.forEach((values,r)=>{const tr=element('tr'),height=Math.max(2400,...values.map((v,c)=>Math.ceil(Math.max(1,text(v).length)/(widths[c]/950))*1450+500));totalHeight+=height;
        for(let c=0;c<cols;c++){const tc=cellTemplate.cloneNode(true);tc.setAttribute('header',r===0?'1':'0');tc.setAttribute('borderFillIDRef',r===0?'4':'3');const sub=find(tc,'subList');sub.replaceChildren(paragraph(values[c],r===0?'cellHead':'cell'));const addr=find(tc,'cellAddr');addr.setAttribute('rowAddr',r);addr.setAttribute('colAddr',c);const sz=find(tc,'cellSz');sz.setAttribute('width',widths[c]);sz.setAttribute('height',height);tr.append(tc);}tbl.append(tr);
      });find(tbl,'sz').setAttribute('width',width);find(tbl,'sz').setAttribute('height',totalHeight);const p=paragraph('');find(p,'run').prepend(tbl);sec.append(p);
    }
    parts['Contents/section0.xml']=serializer.serializeToString(doc);
    const manifest=parser.parseFromString(parts['Contents/content.hpf'],'application/xml');manifest.getElementsByTagNameNS('http://www.idpf.org/2007/opf/','title')[0].textContent=plan.title;parts['Contents/content.hpf']=serializer.serializeToString(manifest);
    parts['Preview/PrvText.txt']=plan.blocks.map(b=>b.type==='table'?[b.heads,...b.rows].map(r=>r.join('\t')).join('\n'):b.text).join('\n');
    for(const name of Object.keys(parts))if(/\.(xml|hpf|rdf)$/.test(name)&&!parts[name].startsWith('<?xml'))parts[name]='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+parts[name];
    return zip([['mimetype','application/hwp+zip'],...Object.entries(parts).filter(([name])=>name!=='mimetype')]);
  }
  root.BipaPlanHwpx={generate};if(typeof module!=='undefined')module.exports=root.BipaPlanHwpx;
})(typeof globalThis!=='undefined'?globalThis:this);
