import {driver} from './vendor/driver.js';
const $=selector=>document.querySelector(selector);
const labels={inicio:'Primeros pasos',jugadores:'Crear un jugador',revision:'Revisar un video',devoluciones:'Seguir las correcciones',evolucion:'Leer los avances',perfil:'Completar mi perfil'};
const step=(element,title,description)=>({element,popover:{title,description}});
const tours={
 inicio:[
  step('nav [data-view="jugadores"]','1. Creá su ficha','Empezá por Jugadores: guardá el nombre, el grupo y el objetivo de cada persona que entrenás.'),
  step('nav [data-view="revision"]','2. Mirá el movimiento','En el Estudio de video cargás el archivo, elegís un momento y dibujás tu corrección. El video original se usa durante esa sesión.'),
  step('nav [data-view="devoluciones"]','3. Dejá una indicación clara','La captura y tu explicación quedan juntas. Podés copiarlas para compartir por WhatsApp y marcar qué sigue pendiente.'),
  step('nav [data-view="evolucion"]','4. Acompañá el avance','Registrá las sesiones y las mediciones que tengas. El historial genera gráficos y reportes con esos datos.'),
  step('nav [data-view="perfil"]','5. Completá tu perfil','Guardá tu WhatsApp con código de país para incluirlo en las devoluciones que copies.'),
  step('#helpButton','Volvé cuando lo necesites','Desde Ayuda podés repetir este recorrido o abrir una guía de la sección en la que estés. Ya podés crear tu primer jugador.')
 ],
 jugadores:[step('[data-add]','Una ficha por jugador','Usá Nuevo jugador para ingresar nombre, grupo, mano de lanzamiento y objetivo. La guía no crea fichas de ejemplo.'),step('#search','Encontrá a quien vas a entrenar','Buscá por nombre u objetivo y filtrá por grupo.'),step('#playerCards','Todo su proceso, a mano','Cuando crees una ficha, sus botones te llevarán a la revisión de video, el historial y la evolución.')],
 revision:[step('#uploadButton','Cargá el video recibido','Primero creá una ficha en Jugadores. Después cargá un video del dispositivo, de hasta 250 MB. El archivo original no se sube al servidor.'),step('.videoControls','Elegí el momento','Pausá, bajá la velocidad o avanzá en pasos de 0,03 segundos. Capturar momento habilita el dibujo sobre esa imagen.'),step('.tools','Marcá el detalle','Elegí flecha, línea, círculo o lápiz. Podés cambiar el color y deshacer trazos. La lámina de práctica permite probar sin un video.'),step('#playerSelect','Asigná la devolución','Elegí el jugador al que corresponde. Si todavía no tenés fichas, creá la primera desde Jugadores.'),step('#focus','Explicá qué trabajar','Completá el foco y tu indicación; agregá un ejercicio o próximo paso concreto.'),step('#saveFeedback','Guardá la corrección','Necesitás jugador, captura, foco e indicación. Guardar conserva la imagen y el texto en su historial. Las láminas de práctica no suman a los reportes.')],
 devoluciones:[step('#historyPlayer','Consultá su historial','Elegí un jugador para ver sus capturas, indicaciones y ejercicios.'),step('.feedback','Dale seguimiento','En cada devolución real podés elegir Pendiente, En trabajo o Resuelta. Ese estado aparece en Evolución. Si aún no hay devoluciones, guardá una desde el Estudio de video.'),step('[data-go="revision"]','Compartí y seguí trabajando','Cada devolución permite descargar la imagen y copiar el texto para enviarlos por WhatsApp. Nueva corrección abre el estudio; no se envía nada automáticamente.')],
 evolucion:[step('#reportPlayer','Elegí el proceso que querés ver','Seleccioná un jugador. Si no tenés fichas, empezá desde Jugadores.'),step('#addRecord','Registrá una sesión','Ingresá fecha, contexto y observaciones. Velocidad media (mph), lanzamientos y strikes son opcionales: dejá vacío lo que no mediste.'),step('#reportDays','Compará con contexto','Filtrá el período y el tipo de sesión. Para comparar velocidades hacen falta al menos dos fechas y un mismo contexto.'),step('#progressReport','Leé los números con criterio','Los porcentajes usan conteos completos. Las correcciones resueltas reflejan tu evaluación; la aplicación no mide la técnica ni la velocidad desde el video.'),step('#exportReport','Llevate el reporte','Descargá un CSV para abrirlo en Excel o compartirlo. Incluye los registros y correcciones del período elegido.')],
 perfil:[step('#profileForm','Tu nombre y contacto','Completá tu WhatsApp con código de país y guardá el perfil. Se incluirá al copiar nuevas devoluciones.'),step('#passwordForm','Tu acceso, a mano','Podés cambiar la contraseña desde este formulario. Si la olvidás, la pantalla de ingreso permite recuperarla por correo.')]
};
const dialog=document.createElement('dialog');dialog.id='helpDialog';dialog.setAttribute('aria-labelledby','helpTitle');document.body.append(dialog);
let activeTour=null,returnFocus=null,marking=null;
const fallbackKey='pitching-guide-v1-'+window.pitchingSession.user.id;
function locallySeen(){try{return localStorage.getItem(fallbackKey)==='seen';}catch{return false;}}
async function markSeen(){
 if(window.pitchingSession.user.onboardingSeen||marking)return marking;
 try{localStorage.setItem(fallbackKey,'seen');}catch{}
 marking=window.pitchingApi('/api/onboarding',{}).catch(()=>{}).finally(()=>{marking=null;});return marking;
}
function openHelp(welcome=false){
 returnFocus=document.activeElement;
 dialog.innerHTML=`<div class="dialoghead"><h2 id="helpTitle">${welcome?'Bienvenido a tu espacio, DEE':'¿Por dónde seguimos?'}</h2><button type="button" class="iconbtn" id="closeHelp" aria-label="Cerrar ayuda">×</button></div><p class="sub">${welcome?'Un recorrido breve para crear fichas, revisar movimientos y acompañar los avances. Podés salir cuando quieras.':'Elegí una guía. Cada recorrido señala las herramientas sin crear ni modificar registros.'}</p>${welcome?'<button class="primary" id="startWelcome">Conocer la aplicación</button><button class="secondary" id="skipWelcome">Ahora no</button>':`<button class="primary" id="contextGuide">Guía de esta sección</button><div class="guide-options">${Object.entries(labels).map(([key,label])=>`<button class="secondary" data-tour="${key}">${label}</button>`).join('')}</div>`}<small>Las guías siempre quedan disponibles en Ayuda.</small>`;
 $('#closeHelp').onclick=()=>{void markSeen();dialog.close();};
 if(welcome){$('#startWelcome').onclick=()=>{void markSeen();startTour('inicio');};$('#skipWelcome').onclick=()=>{void markSeen();dialog.close();};}
 else{$('#contextGuide').onclick=()=>startTour(window.pitchingHelp.getView());dialog.querySelectorAll('[data-tour]').forEach(button=>button.onclick=()=>startTour(button.dataset.tour));}
 dialog.showModal();
}
dialog.addEventListener('cancel',()=>{void markSeen();});
dialog.addEventListener('close',()=>{if(!activeTour)(returnFocus?.isConnected?returnFocus:$('#helpButton')).focus();});
function startTour(key){
 if(!tours[key])return;
 // An overview only highlights navigation. A section guide opens its page through
 // the existing unsaved-correction confirmation; cancellation preserves the draft.
 if(key!=='inicio'&&!window.pitchingHelp.navigate(key))return;
 dialog.close();
 const steps=tours[key].map(s=>{
  const el=$(s.element);
  // Video already loaded: point to the replacement control, not a hidden upload button.
  if(s.element==='#uploadButton'&&el?.offsetParent===null&&$('#replace')?.offsetParent!==null)return {...s,element:'#replace'};
  return el&&el.getClientRects().length?s:{popover:s.popover};
 });
 activeTour=driver({steps,animate:!matchMedia('(prefers-reduced-motion: reduce)').matches,smoothScroll:false,disableActiveInteraction:true,allowClose:true,overlayOpacity:.65,stagePadding:6,stageRadius:8,showProgress:true,progressText:'{{current}} de {{total}}',nextBtnText:'Siguiente',prevBtnText:'Atrás',doneBtnText:'Listo',popoverClass:'pitching-guide',
  onPopoverRender(popover){popover.closeButton.setAttribute('aria-label','Salir de la guía');popover.nextButton.focus();},
  onDestroyed(){activeTour=null;void markSeen();$('#helpButton').focus();}
 });activeTour.drive();
}
$('#helpButton').onclick=()=>openHelp();
if(!window.pitchingSession.user.onboardingSeen&&!locallySeen())openHelp(true);
else if(!window.pitchingSession.user.onboardingSeen)void markSeen();
