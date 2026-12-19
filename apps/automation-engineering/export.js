// Small uncompressed ZIP writer for local project and Open XML exports.
(()=>{
function zip(files){
 const data=[],dir=[],enc=new TextEncoder()
 const u=(a,n)=>Array.from({length:n},(_,i)=>a>>>(i*8)&255)
 let size=0
 for(const [path,source] of Object.entries(files)){
   const name=enc.encode(path),bytes=enc.encode(source)
   let c=-1
   for(const byte of bytes){c^=byte;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
   const fields=[20,0,0,0,0,0,0,0,33,0,...u(~c,4),...u(bytes.length,4),...u(bytes.length,4),...u(name.length,2),0,0]
   const header=new Uint8Array([80,75,3,4,...fields,...name])
   data.push(header,bytes)
   dir.push(80,75,1,2,20,0,...fields,...Array(10).fill(0),...u(size,4),...name)
   size+=header.length+bytes.length
 }
 const n=u(data.length/2,2)
 return new Blob([...data,new Uint8Array(dir),new Uint8Array([80,75,5,6,0,0,0,0,...n,...n,...u(dir.length,4),...u(size,4),0,0])],{type:'application/zip'})
}
function book(rows){
 const ns='http://schemas.openxmlformats.org/',rel=ns+'officeDocument/2006/relationships',sheet=ns+'spreadsheetml/2006/main'
 const links=(type,path)=>'<Relationships xmlns="'+ns+'package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/'+type+'" Target="'+path+'"/></Relationships>'
 const xml=s=>String(s).replace(/[\u0000-\u0008\u000b-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 return zip({
 '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
 '_rels/.rels':links('officeDocument','xl/workbook.xml'),
 'xl/workbook.xml':'<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets><sheet name="Lab" sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':links('worksheet','worksheets/sheet1.xml'),
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+sheet+'"><cols><col min="1" max="12" width="36" customWidth="1"/></cols><sheetData>'+rows.map(row=>'<row>'+row.map(v=>typeof v==='number'?'<c><v>'+v+'</v></c>':'<c t="inlineStr"><is><t>'+xml(v)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>'
 })
}
function download(name,value,type='text/plain'){
 const a=document.createElement('a');a.href=URL.createObjectURL(value instanceof Blob?value:new Blob([value],{type}));a.download='Lab-'+name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
window.exportsLab=(op,p,el,id)=>{
 const json=JSON.stringify(p,null,2),rows=[[p.name,'R'+p.revision,p.station,new Date().toISOString()],[id?'Hanya simulasi':'Simulation only']]
 function add(k,v){if(v&&typeof v==='object')Object.entries(v).forEach(([a,b])=>add(k+'.'+a,b));else rows.push([k,v])}
 add(p.station,p.data[p.station]||{})
 for(const row of el.querySelectorAll('tr'))rows.push([...row.cells].map(c=>c.innerText))
 for(const line of el.innerText.split('\n'))if(line.trim())rows.push(line.split('\t'))
 const csv=rows.map(row=>row.map(v=>'"'+String(v).replace(/^\s*[=+@-]/,x=>"'"+x).replaceAll('"','""')+'"').join(',')).join('\r\n')
 op('JSON',()=>download('project.json',json,'application/json'))
 op('CSV',()=>download('report.csv','\ufeff'+csv,'text/csv'))
 op('XLSX',()=>download('report.xlsx',book(rows)))
 op('ZIP',()=>download('archive.zip',zip({'project.json':json,'report.csv':csv})))
 el.querySelectorAll('svg').forEach((s,i)=>{
 const node=s.cloneNode(true);node.setAttribute('xmlns','http://www.w3.org/2000/svg')
 const view=s.viewBox.baseVal,w=view.width||s.clientWidth||800,h=view.height||s.clientHeight||400
 node.setAttribute('width',w);node.setAttribute('height',h)
 const blob=new Blob([node.outerHTML],{type:'image/svg+xml'})
 op('SVG '+(i+1),()=>download(i+1+'.svg',blob))
 op('PNG '+(i+1),async()=>{const im=new Image();im.src=URL.createObjectURL(blob);await im.decode()
 const c=document.createElement('canvas');c.width=2*w;c.height=2*h;c.getContext('2d').drawImage(im,0,0,c.width,c.height)
 c.toBlob(x=>download(i+1+'.png',x));URL.revokeObjectURL(im.src)})
 })
}
})()
