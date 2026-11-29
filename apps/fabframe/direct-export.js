/* Direct export binding; existing FreeCAD and drawing exports remain available. */
$('step').onclick=()=>{if(!state)return;try{save('frame.step',FabCad.step(state),'application/step');$('status').textContent='STEP 3D siap. Verifikasi unit mm dan geometri pada CAD tujuan.'}catch(e){$('status').textContent='Ekspor STEP gagal: '+e.message}};
