// Orthographic and isometric projections share the same member coordinates.
function projection(q, mode, angle = 0) {
  const odd = angle % 2;
  const w = odd ? q.d : q.w, d = odd ? q.w : q.d, h = q.h;
  const extent = mode === "iso" ? [(w+d)*Math.sqrt(3)/2, (w+d)/2+h] :
    [mode === "side" ? d : w, mode === "top" ? d : h];
  const scale = Math.min(485/extent[0], 295/extent[1]);
  const left = 309 - extent[0]*scale/2, top = 174 - extent[1]*scale/2;
  function point(x,y,z) {
    let [u,v] = mode === "iso" ? [(x+y)*Math.sqrt(3)/2, (x+d-y)/2+h-z] :
      [mode === "side" ? y : x, mode === "top" ? d-y : h-z];
    return [left+scale*u, top+scale*v];
  }
  const blocks = q.parts.map(([x,y,z,a,b,c,axis],i) => {
    for(let k=0;k<angle;k++) [x,y,a,b] = [(k%2?q.w:q.d)-y-b,x,b,a];
    return {x,y,z,a,b,c,axis,i,depth:x+a/2-y-b/2};
  }).sort((a,b)=>a.depth-b.depth);
  const polygon = (pts, fill) => `<polygon points="${pts.map(p=>point(...p).join(",")).join(" ")}" fill="${fill}" stroke="#183e36" stroke-width=".85" stroke-linejoin="round"/>`;
  const shapes = blocks.map(({x,y,z,a,b,c,axis,i})=>{
    const X=x+a,Y=y+b,Z=z+c,t=q.t;
    const front=[[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]];
    const side=[[X,y,z],[X,Y,z],[X,Y,Z],[X,y,Z]];
    const lid=(r)=>[[x+r,y+r,Z],[X-r,y+r,Z],[X-r,Y-r,Z],[x+r,Y-r,Z]];
    if (mode==="front" && (y!==0 || axis===1)) return "";
    if (mode==="side" && (X<q.w-0.00001 || axis===0)) return "";
    if (mode==="top" && Z<h-0.00001) return "";
    let html = "";
    if (mode==="iso"||mode==="front") html+=polygon(front,"#81ab99");
    if (mode==="iso"||mode==="side") html+=polygon(side,mode==="side"?"#81ab99":"#355f54");
    if (mode==="iso"||mode==="top") {
      html+=polygon(lid(0),"#c3dbcc");
      if (axis===2) html+=polygon(lid(t),"#25483e");
    }
    return `<g data-member="${i+1}">${html}</g>`;
  }).join("");
  function dimension([x,y],[a,b],dx,dy,value) {
    const X=x+dx,Y=y+dy,A=a+dx,B=b+dy;
    const rot=Math.atan2(B-Y,A-X)*180/Math.PI;
    return `<path d="M${x} ${y}l${dx} ${dy}L${A} ${B}L${a} ${b}" stroke="#578074" fill="none"/>
      <g transform="translate(${(X+A)/2} ${(Y+B)/2}) rotate(${rot})">
        <text text-anchor="middle" dy="5" font-size="16" font-family="monospace" stroke="#f6f8f3" stroke-width="6" paint-order="stroke" fill="#163d33">${num(value)}</text>
      </g>`;
  }
  const origin=point(0,0,0), corner=point(w,0,0), far=point(w,d,0);
  const dims= mode==="iso" ?
    dimension(origin,corner,-12,25,w)+dimension(corner,far,12,25,d)+dimension(far,point(w,d,h),34,0,h) :
    dimension(origin, point(w,d*(mode==="side"),0),0,25,extent[0])+
    dimension(point(w,d*(mode==="side"),0),point(w,d,h),35,0,extent[1]);
  return shapes+dims;
}

const escapeXML = s => String(s).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
function drawing(q) {
  const labels=[L("Front","Depan"),L("Side","Samping"),L("Top","Atas")];
  const views=["front","side","top"].map((mode,i)=>{
    const x=i===1?620:20, y=i===2?450:70;
    return `<text x="${x+15}" y="${y+24}">${labels[i]}</text>
      <g transform="translate(${x} ${y+25}) scale(.9)">${projection(q,mode)}</g>`;
  }).join("");
  const rows=q.parts.map(([x,y,z,a,b,c,axis],i)=>{
    const cells=["M"+String(i+1).padStart(2,"0"),partName(["Width rail","Depth rail","Leg"][axis]),[a,b,c][axis],x,y,z];
    return `<g transform="translate(0 ${522+i*18})">${cells.map((v,j)=>`<text x="${[638,700,875,960,1040,1110][j]}">${v}</text>`).join("")}</g>`;
  }).join("");
  const name=escapeXML($("projectname").value), rev=escapeXML($("revision").value);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="930" viewBox="0 0 1200 930">
    <rect width="1200" height="930" fill="white"/><g font-family="Arial,sans-serif" fill="#183e36" font-size="16">
    <text x="35" y="35" font-weight="bold" font-size="22">FABFRAME 4.1 / ${L("Frame layout","Susunan rangka")}</text>
    <text x="35" y="60" font-size="14">${name}</text><text x="880" y="38" font-size="14">Rev. ${rev}</text>
    <path d="M20 75H1180M20 450H1180M20 830H1180M610 75V830" stroke="#9eb6ad" fill="none"/>
    ${views}<text x="638" y="476">${L("Member origins and cut lengths","Titik awal dan panjang potong")} · mm</text>
    <g font-size="13"><text x="638" y="500">ID</text><text x="700" y="500">${L("Part","Bagian")}</text>
    <text x="875" y="500">L</text><text x="960" y="500">X</text><text x="1040" y="500">Y</text><text x="1110" y="500">Z</text>${rows}</g>
    <text x="35" y="855">SHS ${q.s} × ${q.s} × ${q.t} mm · ${escapeXML($("material").selectedOptions[0].textContent)} · ${q.w} × ${q.d} × ${q.h} mm</text>
    <text x="35" y="881">${L("Origin at front left, floor level. X right, Y back, Z up. Each row gives the minimum corner of one tube.","Titik nol di kiri depan pada lantai. X ke kanan, Y ke belakang, Z ke atas. Koordinat tiap profil menunjukkan sudut minimumnya.")}</text>
    <text x="35" y="907">${L("Use stated dimensions. Check tolerances, welds and structural capacity before fabrication.","Gunakan angka ukuran. Periksa toleransi, las, dan kapasitas struktur sebelum fabrikasi.")}</text>
    </g></svg>`;
}
