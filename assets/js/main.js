import {init} from './app.js';
try { init(); } catch (err) {
 const notice=document.querySelector('#notice');
 notice.textContent='No se pudo iniciar FlowDesk. Comprueba que el navegador permita el almacenamiento local.';
 notice.hidden=false;notice.classList.add('error');
 const live=document.querySelector('#live-notice');if(live)live.textContent=notice.textContent;
}
