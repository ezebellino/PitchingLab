const $=s=>document.querySelector(s),form=$('#authForm'),error=$('#authError'),button=$('#authSubmit');
const mode=location.pathname,activating=mode==='/activate',resetting=mode==='/reset',forgot=mode==='/forgot';
if(mode==='/login'&&new URLSearchParams(location.search).get('notice')==='activated'){$('#authDescription').textContent='La cuenta ya fue creada. Ingresá con el correo y la contraseña que elegiste. Si no recordás la contraseña, podés recuperarla abajo.';history.replaceState(null,'','/login');}
let invitation=(activating||resetting)?new URLSearchParams(location.hash.slice(1)).get('token'):null;
if(activating||resetting){
 history.replaceState(null,'',mode);$('#confirmLabel').hidden=false;form.elements.confirmPassword.required=true;form.elements.password.minLength=12;form.elements.password.autocomplete='new-password';$('#passwordHint').hidden=false;$('#loginHelp').hidden=true;$('#forgotLink').hidden=true;
 if(activating){$('#activationFields').hidden=false;form.elements.name.required=true;$('#authTitle').textContent='Tu espacio empieza acá.';$('#authDescription').textContent='Creá tu cuenta administradora y guardá tus datos de contacto.';$('#authEyebrow').textContent='BIENVENIDO, DEE';button.textContent='Crear mi cuenta';$('#authFoot').textContent='Invitación privada, válida una sola vez. Guardá el correo que elijas para volver a ingresar.';$('#authFoot').insertAdjacentHTML('beforeend',' <a href="/login">¿Ya creaste la cuenta? Iniciá sesión</a>');}
 else{$('#authTitle').textContent='Elegí una nueva contraseña.';$('#authDescription').textContent='Al guardar el cambio se cerrarán tus sesiones anteriores.';$('#emailLabel').hidden=true;form.elements.email.required=false;button.textContent='Guardar contraseña';$('#authFoot').textContent='El enlace vence a los 30 minutos y se puede usar una sola vez.';}
 if(!invitation){error.textContent='Abrí el enlace completo. Si ya creaste tu cuenta, usá Iniciar sesión. Si todavía no la creaste y el enlace venció, solicitá uno nuevo.';error.hidden=false;button.disabled=true;}
}
if(forgot){$('#authTitle').textContent='Recuperá tu acceso.';$('#authDescription').textContent='Ingresá el correo con el que creaste tu cuenta.';$('#passwordLabel').hidden=true;form.elements.password.required=false;$('#loginHelp').hidden=true;$('#forgotLink').hidden=true;button.textContent='Solicitar enlace';$('#authFoot').innerHTML='<a href="/login">Volver a iniciar sesión</a>';}
$('#showPassword').onclick=e=>{const input=form.elements.password,showing=input.type==='password';input.type=showing?'text':'password';e.currentTarget.textContent=showing?'Ocultar':'Mostrar';e.currentTarget.setAttribute('aria-label',showing?'Ocultar contraseña':'Mostrar contraseña');};
form.onsubmit=async e=>{
 e.preventDefault();error.hidden=true;error.className='form-error';
 if((activating||resetting)&&form.elements.password.value!==form.elements.confirmPassword.value){error.textContent='Las contraseñas no coinciden.';error.hidden=false;return;}
 button.disabled=true;const label=button.textContent;button.textContent='Procesando…';
 try{
  let data={email:form.elements.email.value,password:form.elements.password.value};
  if(activating)Object.assign(data,{token:invitation,name:form.elements.name.value,whatsapp:form.elements.whatsapp.value});
  if(resetting)data={token:invitation,password:form.elements.password.value};
  if(forgot)data={email:form.elements.email.value};
  const endpoint=activating?'/api/activate':resetting?'/api/reset':forgot?'/api/recovery':'/api/login';
  const response=await fetch(endpoint,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json();if(activating&&result.code==='ACCOUNT_ALREADY_CREATED'){location.replace('/login?notice=activated');return;}if(!response.ok)throw Error(result.error||'No pudimos completar la solicitud.');
  if(forgot){error.textContent=result.message;error.className='profile-success';error.hidden=false;button.textContent='Solicitud recibida';return;}
  invitation=null;form.reset();location.replace(resetting?'/login':'/');
 }catch(err){error.textContent=err.message==='Failed to fetch'?'No hay conexión. Intentá nuevamente.':err.message;error.hidden=false;button.disabled=false;button.textContent=label;}
};

window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
