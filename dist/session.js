try {
  const response=await fetch('/api/me',{credentials:'same-origin',cache:'no-store'});
  if(!response.ok){location.replace('/login');}else{
    const data=await response.json();window.pitchingSession=data;
    window.pitchingApi=async(path,body)=>{
      const response=await fetch(path,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-CSRF-Token':window.pitchingSession.csrf},body:JSON.stringify(body)});
      if(response.status===401){location.replace('/login');throw Error('La sesión venció.');}
      const result=await response.json();if(!response.ok)throw Error(result.error||'No pudimos guardar el cambio.');
      if(result.user)window.pitchingSession.user=result.user;if(result.csrf)window.pitchingSession.csrf=result.csrf;return result;
    };
    const training=await fetch('/api/training',{credentials:'same-origin',cache:'no-store'});
    if(!training.ok)throw Error('Historial no disponible');
    window.pitchingData=await training.json();
    window.pitchingInsights=await import('/insights.js');
    await import('/app.js');
    try{await import('/guide.js');}catch{document.querySelector('#helpButton').disabled=true;document.querySelector('#helpButton').title='No pudimos cargar las guías. Recargá la página para reintentar.';}
  }
}catch{document.querySelector('#main').textContent='No pudimos conectar con tu cuenta. Recargá la página para volver a intentar.';}
// A cached back navigation after logout must revalidate with the server.
window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
