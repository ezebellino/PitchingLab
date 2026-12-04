const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const KEY='diegote-lab-v1';
const initial={players:[{id:'demo-1',name:'Lucía Fernández',group:'Selección Femenina',hand:'Derecha',goal:'Trabajar la estabilidad y la consistencia del lanzamiento.',demo:true},{id:'demo-2',name:'Tomás Rodríguez',group:'Personalizados',hand:'Izquierda',goal:'Revisar la secuencia del movimiento con el entrenador.',demo:true},{id:'demo-3',name:'Valentina López',group:'Selección Femenina',hand:'Derecha',goal:'Comparar la ejecución entre sesiones.',demo:true}],feedback:[]};
let state;try{state=JSON.parse(localStorage.getItem(KEY))||structuredClone(initial)}catch{state=structuredClone(initial)}
let view='inicio', selected=state.players[0]?.id||'', videoURL=null, capture=null, strokes=[], tool='arrow', color='#ffcc47', draft=false, sourceTime=0, isDemo=false;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const initials=n=>n.split(' ').slice(0,2).map(x=>x[0]).join('');
const player=id=>state.players.find(p=>p.id===id);
function toast(t){$('#toast').textContent=t;$('#toast').style.display='block';clearTimeout(window.toastTimer);window.toastTimer=setTimeout(()=>$('#toast').style.display='none',4500)}
function persist(){try{localStorage.setItem(KEY,JSON.stringify(state));return true}catch{toast('No hay espacio disponible. Exportá un respaldo antes de continuar.');return false}}
function download(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
function saveImage(data,name){const a=document.createElement('a');a.href=data;a.download=name;a.click()}
function navigate(v){if(draft&&!confirm('Hay una corrección sin guardar. ¿Querés salir y descartarla?'))return;draft=false;view=v;render()}
const heading=(title,sub,action='')=>`<div class="heading"><div><div class="eyebrow">PITCHING LAB / ${view==='inicio'?'TU DÍA A DÍA':'ENTRENAMIENTO'}</div><h1>${title}</h1><p class="sub">${sub}</p></div>${action}</div>`;
const addBtn='<button class="primary" data-add>＋ Nuevo jugador</button>';
const demoNotice='<div class="notice">Datos de ejemplo para explorar el espacio. Creá las fichas reales de tus jugadores cuando estés listo.</div>';
function field(){return `<svg class="field" viewBox="0 0 400 400" fill="none" aria-hidden="true"><circle cx="200" cy="200" r="172" stroke="#526b85" stroke-dasharray="3 8"/><circle cx="200" cy="200" r="135" stroke="#2d425b"/><path d="M200 335 63 198Q200 -15 337 198Z" fill="#20364b" stroke="#617e99"/><path d="m200 335-92-92 92-92 92 92Z" fill="#2b4961" stroke="#90b9d9"/><path d="m200 335 0-184m-92 92h184" stroke="#65859f" stroke-dasharray="4 7"/><circle cx="200" cy="244" r="19" fill="#b3dafa"/><path d="m190 244h20" stroke="#1c3753" stroke-width="3"/><path d="m200 328 6 5v7h-12v-7Z" fill="#e8f5ff"/><rect x="104" y="239" width="8" height="8" fill="#d6eafb" transform="rotate(45 108 243)"/><rect x="288" y="239" width="8" height="8" fill="#d6eafb" transform="rotate(45 292 243)"/><rect x="196" y="147" width="8" height="8" fill="#d6eafb" transform="rotate(45 200 151)"/></svg>`}
function playerRows(){return state.players.slice(0,4).map(p=>`<div class="row"><span class="avatar">${esc(initials(p.name))}</span><div class="grow"><h3>${esc(p.name)}</h3><small>${esc(p.group)}${p.demo?' · Ejemplo':''}</small></div><span class="pill">${state.feedback.filter(f=>f.playerId===p.id).length} correcciones</span><button class="textbtn" data-review="${p.id}">Revisar</button></div>`).join('')||'<div class="emptycard">Creá tu primer jugador para comenzar.</div>'}
function home(){return heading('Cada detalle hace la diferencia.','Tu espacio para acompañar el próximo lanzamiento.',addBtn)+`<section class="hero"><div><span class="eyebrow">OBSERVAR. CORREGIR. EVOLUCIONAR.</span><h2>Una buena corrección.<br>Un mejor lanzamiento.</h2><p>Transformá cada video en una indicación clara. Tu mirada de entrenador, en cada detalle.</p><button class="primary" data-go="revision">▣ Abrir estudio de video</button></div>${field()}</section><div class="stats"><div class="stat"><div><span>Jugadores en tu espacio</span><strong>${state.players.length.toString().padStart(2,'0')}</strong></div><i>♙</i></div><div class="stat"><div><span>Correcciones guardadas</span><strong>${state.feedback.length.toString().padStart(2,'0')}</strong></div><i>▣</i></div><div class="stat"><div><span>Grupos de entrenamiento</span><strong>${new Set(state.players.map(p=>p.group)).size.toString().padStart(2,'0')}</strong></div><i>◫</i></div></div><div class="columns"><section class="panel"><div class="panelhead"><h2>Tus jugadores</h2><button class="textbtn" data-go="jugadores">Ver todos</button></div>${playerRows()}</section><section class="panel"><div class="panelhead"><h2>De la mirada a la mejora</h2></div><div class="tip">${[['Elegí un video','Cargá el archivo recibido por WhatsApp.'],['Marcá lo importante','Capturá un momento y dibujá sobre él.'],['Dejá una indicación','Guardá y compartí la devolución.']].map((s,i)=>`<div class="step"><b>${i+1}</b><div><h3>${s[0]}</h3><small>${s[1]}</small></div></div>`).join('')}</div></section></div>`}
function roster(){return heading('Jugadores','Cada proceso tiene su propia historia.',addBtn)+(state.players.some(p=>p.demo)?demoNotice:'')+`<div class="filters"><input id="search" aria-label="Buscar jugador" placeholder="Buscar por nombre u objetivo…"><select id="group" aria-label="Filtrar grupo"><option value="">Todos los grupos</option><option>Selección Femenina</option><option>Personalizados</option></select></div><div class="cards" id="playerCards"></div>`}
function renderPlayers(){const q=$('#search').value.toLocaleLowerCase(),g=$('#group').value;$('#playerCards').innerHTML=state.players.filter(p=>(!g||p.group===g)&&(p.name+' '+p.goal).toLocaleLowerCase().includes(q)).map(p=>`<article class="panel player"><span class="avatar">${esc(initials(p.name))}</span><h3>${esc(p.name)}</h3><span class="pill">${esc(p.group)}</span><p>${esc(p.goal||'Sin objetivo definido todavía.')}</p><div class="meta">Lanza con ${esc(p.hand.toLowerCase())}${p.demo?' · Perfil de ejemplo':''}</div><button class="secondary" data-review="${p.id}">Abrir revisión</button><button class="textbtn" style="margin-top:12px" data-history="${p.id}">Ver historial (${state.feedback.filter(f=>f.playerId===p.id).length})</button></article>`).join('')||'<div class="panel emptycard">No hay jugadores que coincidan con la búsqueda.</div>';bindActions()}
function studio(){return heading('Estudio de video','Tu mirada, cuadro a cuadro. Una indicación a la vez.')+`<div class="studio"><div><div class="viewer"><div class="stage"><div class="empty" id="videoEmpty"><span class="bigicon">▣</span><h3>El próximo avance empieza acá.</h3><p>Cargá un video del dispositivo para revisar el lanzamiento.</p><button class="primary" id="uploadButton">＋ Cargar video</button><p>MP4, MOV o WebM · Hasta 250 MB<br>El video se utiliza solo durante esta sesión.</p><button class="textbtn" id="demoCapture">Probar dibujo con una lámina</button></div><video id="video" class="hidden" controls playsinline preload="metadata"></video></div><div class="videoControls"><button id="back" disabled aria-label="Retroceder 0,03 segundos">−0,03 s</button><button id="forward" disabled aria-label="Avanzar 0,03 segundos">+0,03 s</button><select id="speed" aria-label="Velocidad de reproducción"><option value="0.25">0,25×</option><option value="0.5">0,5×</option><option value="1" selected>1×</option></select><button id="capture" disabled>Capturar momento</button><small id="time">00:00.00</small><button id="replace" class="hidden">Cambiar video</button></div></div><input type="file" accept="video/*" id="videoFile" hidden><div class="panel sectiongap"><div class="capturetitle"><h3>Tu captura anotada</h3><small id="captureInfo">Capturá un momento para comenzar</small></div><div class="tools"><button data-tool="arrow" class="selected">Flecha</button><button data-tool="line">Línea</button><button data-tool="circle">Círculo</button><button data-tool="pen">Lápiz</button><input type="color" id="color" value="#ffcc47" aria-label="Color del dibujo"><button id="undo">Deshacer</button><button id="clear">Limpiar</button></div><div class="canvaswrap"><canvas id="canvas" width="960" height="540" aria-label="Lienzo de anotación: dibujá con el mouse o el dedo"></canvas></div></div></div><aside class="panel studioaside"><h2>La devolución</h2><label>Jugador<select id="playerSelect"><option value="">Elegí un jugador</option>${state.players.map(p=>`<option value="${p.id}" ${p.id===selected?'selected':''}>${esc(p.name)}</option>`).join('')}</select></label><label>Foco de la corrección<input id="focus" maxlength="100" placeholder="Ej.: posición al apoyar el pie"></label><label>Tu indicación<textarea id="note" maxlength="2000" placeholder="¿Qué observaste y qué debería trabajar?"></textarea></label><label>Ejercicio o próximo paso<textarea id="exercise" maxlength="1000" placeholder="Dejá una tarea concreta para la próxima sesión."></textarea></label><div class="notice">La captura y tu explicación quedan juntas en el historial del jugador.</div><button class="primary" id="saveFeedback">Guardar devolución</button><button class="secondary" id="downloadCapture">Descargar captura</button></aside></div>`}
const whatsappKey = 'pitching-lab-whatsapp';
function whatsappNumber(value) {
  const digits = value.trim().replace(/^\+/, '').replace(/[\s()-]/g, '');
  return /^[1-9]\d{7,14}$/.test(digits) ? digits : '';
}

function feedbackText(feedback, number) {
  const exercise = feedback.exercise ? '\n\nPróximo paso: ' + feedback.exercise : '';
  const contact = number ? '\n\nHablar con DEE por WhatsApp: https://wa.me/' + number : '';
  return feedback.focus + '\n' + feedback.note + exercise + '\n— DEE · Pitching Lab' + contact;
}

function whatsappSettings() {
  const number = whatsappNumber(localStorage.getItem(whatsappKey) || '');
  return `<details class="panel">
    <summary>Configurar WhatsApp de DEE</summary>
    <form id="whatsappForm">
      <label>Número internacional de WhatsApp
        <input type="tel" name="phone" autocomplete="tel" maxlength="30" value="${number ? '+' + number : ''}" aria-describedby="whatsappHint">
      </label>
      <p id="whatsappHint"><small>Para un celular argentino, usá +54 9, el código de área sin 0 y el número sin 15. Guardá el campo vacío para quitar el enlace.</small></p>
      <button class="secondary" type="submit">Guardar contacto</button>
    </form>
  </details>`;
}

function saveWhatsapp(input, reportError = toast) {
  const number = whatsappNumber(input.value);
  if (input.value.trim() && !number) {
    reportError('Ingresá un número válido con código de país.');
    input.focus();
    return false;
  }
  try {
    if (number) localStorage.setItem(whatsappKey, number);
    else localStorage.removeItem(whatsappKey);
  } catch {
    reportError('No pudimos guardar el contacto en este navegador.');
    return false;
  }
  input.value = number ? '+' + number : '';
  toast(number ? 'Contacto guardado. Las devoluciones que copies incluirán el enlace.' : 'Enlace de WhatsApp quitado.');
  return true;
}

function bindWhatsappSettings() {
  $('#whatsappForm').onsubmit = event => {
    event.preventDefault();
    saveWhatsapp(event.currentTarget.elements.phone);
  };
}

function setupCoachProfile() {
  const setupKey = 'pitching-lab-coach-setup';
  if (localStorage.getItem(setupKey) || whatsappNumber(localStorage.getItem(whatsappKey) || '')) return;

  const dialog = $('#coachSetup');
  const error = $('#coachSetupError');
  const reportError = message => {
    error.textContent = message;
    error.hidden = false;
  };
  const finish = () => {
    try {
      localStorage.setItem(setupKey, 'done');
    } catch {
      toast('No pudimos guardar esta preferencia en el navegador.');
    }
    dialog.close();
  };

  $('#coachSetupForm').onsubmit = event => {
    event.preventDefault();
    const input = event.currentTarget.elements.phone;
    if (!input.value.trim()) {
      reportError('Ingresá tu número con código de país.');
      input.focus();
      return;
    }
    if (saveWhatsapp(input, reportError)) finish();
  };
  $('#skipCoachSetup').onclick = finish;
  dialog.addEventListener('cancel', event => {
    event.preventDefault();
    finish();
  });
  dialog.showModal();
}

function feedbackView(){const p=player(selected);const items=state.feedback.filter(f=>!selected||f.playerId===selected);return heading('Devoluciones','Una memoria de lo trabajado. Un punto de partida para lo que sigue.',`<button class="primary" data-go="revision">＋ Nueva corrección</button>`)+whatsappSettings()+`<div class="filters"><select id="historyPlayer" aria-label="Filtrar historial"><option value="">Todos los jugadores</option>${state.players.map(x=>`<option value="${x.id}" ${x.id===selected?'selected':''}>${esc(x.name)}</option>`).join('')}</select></div>${p?`<div class="panel profilebanner"><span class="avatar">${esc(initials(p.name))}</span><div><h3>${esc(p.name)}</h3><p>${esc(p.goal)}</p></div></div>`:''}<div class="feedback">${items.map(f=>`<article class="panel"><img src="${f.image}" alt="Captura anotada: ${esc(f.focus)}"><div class="body"><span class="pill">${esc(player(f.playerId)?.name||'Jugador')}</span><h2 style="margin:14px 0 8px">${esc(f.focus)}</h2><small>${new Date(f.date).toLocaleDateString('es-AR')} · ${f.demo?'Lámina de práctica':formatTime(f.time)}</small><p>${esc(f.note)}</p>${f.exercise?`<h3>Próximo paso</h3><p>${esc(f.exercise)}</p>`:''}<div class="actions"><button class="secondary" data-download="${f.id}">Descargar imagen</button><button class="secondary" data-copy="${f.id}">Copiar devolución</button><button class="textbtn" data-delete="${f.id}">Eliminar</button></div></div></article>`).join('')}</div>${!items.length?'<div class="panel emptycard"><span class="eyebrow">EL PROCESO EMPIEZA CON UNA MIRADA</span><h2 style="margin-top:15px">Todavía no hay devoluciones</h2><p>Las capturas y correcciones que guardes aparecerán acá.</p><button class="primary" data-go="revision">Abrir estudio</button></div>':''}`}
function render(){if(videoURL){URL.revokeObjectURL(videoURL);videoURL=null}capture=null;strokes=[];tool='arrow';color='#ffcc47';isDemo=false;$$('nav button').forEach(b=>b.classList.toggle('active',b.dataset.view===view));$('#breadcrumb').textContent='Mi espacio / '+({inicio:'Vista general',jugadores:'Jugadores',revision:'Estudio de video',devoluciones:'Devoluciones'}[view]);$('#main').innerHTML=({inicio:home,jugadores:roster,revision:studio,devoluciones:feedbackView}[view])();bindActions();if(view==='jugadores'){renderPlayers();$('#search').oninput=renderPlayers;$('#group').onchange=renderPlayers}if(view==='revision')setupStudio();if(view==='devoluciones'){bindWhatsappSettings();$('#historyPlayer').onchange=e=>{selected=e.target.value;render()};$$('[data-download]').forEach(b=>b.onclick=()=>saveImage(state.feedback.find(f=>f.id===b.dataset.download).image,'dee-correccion.png'));$$('[data-copy]').forEach(b=>b.onclick=async()=>{const f=state.feedback.find(f=>f.id===b.dataset.copy),text=feedbackText(f, whatsappNumber(localStorage.getItem(whatsappKey) || ''));try{await navigator.clipboard.writeText(text);toast('Devolución copiada. Podés pegarla en WhatsApp.')}catch{download(new Blob([text],{type:'text/plain;charset=utf-8'}),'devolucion.txt');toast('Descargamos la devolución como texto.')}});$$('[data-delete]').forEach(b=>b.onclick=()=>{if(confirm('¿Eliminar esta devolución del historial?')){const old=state.feedback;state.feedback=state.feedback.filter(f=>f.id!==b.dataset.delete);if(persist())render();else state.feedback=old}})}}
function bindActions(){$$('[data-go]').forEach(b=>b.onclick=()=>{if(b.dataset.go==='devoluciones')selected='';navigate(b.dataset.go)});$$('[data-add]').forEach(b=>b.onclick=()=>$('#playerDialog').showModal());$$('[data-review]').forEach(b=>b.onclick=()=>{selected=b.dataset.review;navigate('revision')});$$('[data-history]').forEach(b=>b.onclick=()=>{selected=b.dataset.history;navigate('devoluciones')})}
function formatTime(t){return `${String(Math.floor(t/60)).padStart(2,'0')}:${(t%60).toFixed(2).padStart(5,'0')}`}
function setupStudio(){const video=$('#video'),canvas=$('#canvas'),ctx=canvas.getContext('2d');let active=null;
function paint(){ctx.fillStyle='#e8eef5';ctx.fillRect(0,0,canvas.width,canvas.height);if(capture)ctx.drawImage(capture,0,0,canvas.width,canvas.height);else{ctx.fillStyle='#778ba2';ctx.textAlign='center';ctx.font='20px sans-serif';ctx.fillText('Tu captura aparecerá acá',canvas.width/2,canvas.height/2)}for(const s of [...strokes,...(active?[active]:[])]){ctx.strokeStyle=s.color;ctx.fillStyle=s.color;ctx.lineWidth=5;ctx.lineCap='round';ctx.lineJoin='round';const a=s.points[0],b=s.points.at(-1);ctx.beginPath();if(s.tool==='circle'){ctx.ellipse((a.x+b.x)/2,(a.y+b.y)/2,Math.max(1,Math.abs(a.x-b.x)/2),Math.max(1,Math.abs(a.y-b.y)/2),0,0,Math.PI*2)}else{ctx.moveTo(a.x,a.y);if(s.tool==='pen')s.points.forEach(p=>ctx.lineTo(p.x,p.y));else ctx.lineTo(b.x,b.y)}ctx.stroke();if(s.tool==='arrow'){const angle=Math.atan2(b.y-a.y,b.x-a.x);ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-22*Math.cos(angle-.45),b.y-22*Math.sin(angle-.45));ctx.moveTo(b.x,b.y);ctx.lineTo(b.x-22*Math.cos(angle+.45),b.y-22*Math.sin(angle+.45));ctx.stroke()}}}
const point=e=>{const r=canvas.getBoundingClientRect();return{x:Math.max(0,Math.min(canvas.width,(e.clientX-r.left)*canvas.width/r.width)),y:Math.max(0,Math.min(canvas.height,(e.clientY-r.top)*canvas.height/r.height))}};
canvas.onpointerdown=e=>{if(!capture)return;canvas.setPointerCapture(e.pointerId);active={tool,color,points:[point(e)]};paint()};canvas.onpointermove=e=>{if(!active)return;active.points.push(point(e));paint()};canvas.onpointerup=()=>{if(active){strokes.push(active);active=null;draft=true;paint()}};canvas.onpointercancel=()=>{active=null;paint()};
$$('[data-tool]').forEach(b=>b.onclick=()=>{tool=b.dataset.tool;$$('[data-tool]').forEach(x=>x.classList.toggle('selected',x===b))});$('#color').oninput=e=>color=e.target.value;$('#undo').onclick=()=>{strokes.pop();paint()};$('#clear').onclick=()=>{strokes=[];paint()};
$('#uploadButton').onclick=$('#replace').onclick=()=>$('#videoFile').click();$('#videoFile').onchange=e=>{const file=e.target.files[0];if(!file)return;if(file.size>250*1024*1024){toast('Elegí un video de hasta 250 MB.');return}if(videoURL)URL.revokeObjectURL(videoURL);videoURL=URL.createObjectURL(file);video.src=videoURL;video.classList.remove('hidden');$('#videoEmpty').classList.add('hidden');$('#replace').classList.remove('hidden');$('#capture').disabled=true};video.onloadeddata=()=>{$('#capture').disabled=false;$('#back').disabled=false;$('#forward').disabled=false;toast('Video listo. Pausá en el momento que quieras corregir.')};video.onerror=()=>{toast('El navegador no puede reproducir este formato. Probá un MP4 con H.264.');video.classList.add('hidden');$('#videoEmpty').classList.remove('hidden');$('#capture').disabled=$('#back').disabled=$('#forward').disabled=true};video.ontimeupdate=()=>$('#time').textContent=formatTime(video.currentTime);$('#speed').onchange=e=>video.playbackRate=Number(e.target.value);$('#back').onclick=()=>{video.pause();video.currentTime=Math.max(0,video.currentTime-1/30)};$('#forward').onclick=()=>{video.pause();video.currentTime=Math.min(video.duration,video.currentTime+1/30)};
$('#capture').onclick=()=>{if(capture&&draft&&!confirm('¿Reemplazar la captura y sus dibujos? La explicación se conservará.'))return;video.pause();const c=document.createElement('canvas');c.width=Math.min(video.videoWidth,1280);c.height=Math.round(c.width*video.videoHeight/video.videoWidth);if(!c.width||!c.height)return;try{c.getContext('2d').drawImage(video,0,0,c.width,c.height);capture=c;canvas.width=c.width;canvas.height=c.height;strokes=[];sourceTime=video.currentTime;isDemo=false;draft=true;$('#captureInfo').textContent='Momento '+formatTime(sourceTime);paint()}catch{toast('No pudimos capturar este video. Intentá con otro archivo.')}};
$('#demoCapture').onclick=()=>{if(capture&&draft&&!confirm('¿Reemplazar la captura actual?'))return;const c=document.createElement('canvas');c.width=960;c.height=540;const x=c.getContext('2d');x.fillStyle='#182c41';x.fillRect(0,0,960,540);x.strokeStyle='#345269';x.lineWidth=1;for(let i=0;i<960;i+=60){x.beginPath();x.moveTo(i,0);x.lineTo(i,540);x.stroke()}for(let i=0;i<540;i+=60){x.beginPath();x.moveTo(0,i);x.lineTo(960,i);x.stroke()}x.strokeStyle='#b1d6ed';x.lineWidth=18;x.lineCap='round';x.beginPath();x.moveTo(430,200);x.lineTo(460,310);x.lineTo(370,440);x.moveTo(460,310);x.lineTo(590,430);x.moveTo(440,230);x.lineTo(530,210);x.lineTo(570,135);x.moveTo(440,230);x.lineTo(350,275);x.stroke();x.fillStyle='#b1d6ed';x.beginPath();x.arc(420,158,30,0,Math.PI*2);x.fill();x.fillStyle='#8eabc4';x.font='18px sans-serif';x.fillText('LÁMINA DE PRÁCTICA · No representa una evaluación técnica',35,505);capture=c;canvas.width=960;canvas.height=540;sourceTime=0;isDemo=true;strokes=[];draft=true;$('#captureInfo').textContent='Lámina de práctica';paint()};
['focus','note','exercise'].forEach(id=>$('#'+id).oninput=()=>draft=true);$('#playerSelect').onchange=e=>selected=e.target.value;
$('#downloadCapture').onclick=()=>{if(!capture)return toast('Primero capturá un momento del video.');paint();saveImage(canvas.toDataURL('image/png'),'dee-captura.png')};$('#saveFeedback').onclick=()=>{const id=$('#playerSelect').value,focus=$('#focus').value.trim(),note=$('#note').value.trim(),exercise=$('#exercise').value.trim();if(!id)return toast('Elegí el jugador de esta devolución.');if(!capture)return toast('Primero capturá un momento o probá la lámina.');if(!focus||!note)return toast('Completá el foco de la corrección y tu indicación.');paint();const f={id:crypto.randomUUID(),playerId:id,focus,note,exercise,time:sourceTime,demo:isDemo,date:new Date().toISOString(),image:canvas.toDataURL('image/jpeg',.82)};state.feedback.unshift(f);if(!persist()){state.feedback.shift();return}draft=false;selected=id;navigate('devoluciones');toast('Devolución guardada en el historial.')};paint()}
$$('nav button').forEach(b=>b.onclick=()=>{if(b.dataset.view==='devoluciones')selected='';navigate(b.dataset.view)});$('#closeDialog').onclick=()=>$('#playerDialog').close();$('#playerForm').onsubmit=e=>{e.preventDefault();const data=new FormData(e.target);const name=data.get('name').trim();if(!name)return;const p={id:crypto.randomUUID(),name,group:data.get('group'),hand:data.get('hand'),goal:data.get('goal').trim(),demo:false};state.players.push(p);if(!persist()){state.players.pop();return}$('#playerDialog').close();e.target.reset();if(view==='revision'){$('#playerSelect').insertAdjacentHTML('beforeend',`<option value="${p.id}">${esc(p.name)}</option>`)}else render();toast('Ficha de jugador creada.')};
$('#backup').onclick=()=>download(new Blob([JSON.stringify({version:1,...state},null,2)],{type:'application/json'}),'dee-respaldo.json');$('#restore').onclick=()=>$('#restoreFile').click();$('#restoreFile').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>8*1024*1024)throw Error();const d=JSON.parse(await f.text());if(d.version!==1||!Array.isArray(d.players)||!Array.isArray(d.feedback)||d.players.length>500||d.feedback.length>500)throw Error();const str=(v,max)=>typeof v==='string'&&v.length<=max;const validId=v=>str(v,80)&&/^[a-zA-Z0-9-]+$/.test(v);if(!d.players.every(p=>validId(p.id)&&str(p.name,80)&&str(p.group,80)&&str(p.hand,30)&&str(p.goal,300))||new Set(d.players.map(p=>p.id)).size!==d.players.length)throw Error();if(!d.feedback.every(x=>validId(x.id)&&d.players.some(p=>p.id===x.playerId)&&str(x.focus,100)&&str(x.note,2000)&&str(x.exercise,1000)&&Number.isFinite(x.time)&&!isNaN(Date.parse(x.date))&&typeof x.image==='string'&&/^data:image\/(jpeg|png);base64,[A-Za-z0-9+/=]+$/.test(x.image)))throw Error();if(!confirm('Este respaldo reemplazará los jugadores y las devoluciones de este navegador. ¿Continuar?'))return;const old=state;state={players:d.players,feedback:d.feedback};if(!persist()){state=old;return}draft=false;selected='';view='inicio';render();toast('Respaldo importado.')}catch{toast('No se pudo importar. Elegí un respaldo válido de DEE.')}finally{e.target.value=''}};
window.addEventListener('beforeunload',e=>{if(draft){e.preventDefault();e.returnValue=''}});render();
setupCoachProfile();
