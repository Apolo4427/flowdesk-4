import {createStore,validate,fields,labels,limits,categories,areas,frequencies,priorities,statuses,filterRequests,metrics} from './store.js';
import {videoConfig} from './video-config.js';
const $=(s,root=document)=>root.querySelector(s);
const el=(tag,text,cls)=>{const n=document.createElement(tag);if(text!==undefined)n.textContent=text;if(cls)n.className=cls;return n;};
const link=(text,href,cls)=>{const a=el('a',text,cls);a.href=href;return a;};
const date=v=>new Intl.DateTimeFormat('es-CO',{dateStyle:'medium',timeStyle:'short'}).format(new Date(v));
const statusClass=s=>s==='Finalizada'?'done':s==='En análisis'?'analysis':'pending';
function announce(text, error = false, moveFocus = true) {
    const n = $('#notice');
    n.textContent = text;
    n.hidden = false;
    n.classList.toggle('error', error);

    const live = $('#live-notice');
    if (live) live.textContent = '';
    if (moveFocus) {
        n.focus();
    } else if (live) {
        requestAnimationFrame(() => { live.textContent = text; });
    }
}
function fillSelect(select,values,placeholder='Selecciona una opción'){select.replaceChildren(new Option(placeholder,''),...values.map(v=>new Option(v,v)));}
const dataFrom=form=>Object.fromEntries(new FormData(form));
function setupForm(form,values={}){for(const [k,opts] of Object.entries({area:areas,category:categories,frequency:frequencies,priority:priorities}))fillSelect(form.elements[k],opts);for(const k of fields)form.elements[k].value=values[k]??(k==='priority'?'Media':'');}
function showErrors(form,errors){let first;for(const k of fields){const field=form.elements[k],msg=$(`#error-${k}`,form);msg.textContent=errors[k]||'';field.setAttribute('aria-invalid',String(Boolean(errors[k])));if(errors[k]&&!first)first=field;}if(first)first.focus();return !first;}
function rows(target,items){target.replaceChildren();if(!items.length){const tr=el('tr'),td=el('td','No hay solicitudes para mostrar.','empty');td.colSpan=6;tr.append(td);target.append(tr);return;}for(const r of items){const tr=el('tr');const title=el('th');title.scope='row';title.append(el('strong',r.title),el('small',r.id,'muted'));const status=el('td');status.append(el('span',r.status,'status '+statusClass(r.status)));const action=el('td');const detailLink = link(
    'Ver detalle',
    'detalle-solicitud.html?id=' + encodeURIComponent(r.id),
    'text-link'
);

detailLink.setAttribute(
    'aria-label',
    `Ver detalle de ${r.id}: ${r.title}`
);

action.append(detailLink);tr.append(title,el('td',r.area),el('td',r.category),el('td',r.priority),status,action);target.append(tr);}}
function summary(target,data){target.replaceChildren();for(const k of fields){const row=el('div',undefined,'summary-row');row.append(el('dt',labels[k]),el('dd',data[k]));target.append(row);}}
function renderVideo(config){for(const target of document.querySelectorAll('[data-video]')){target.replaceChildren();if(config.type==='youtube'&&/^[A-Za-z0-9_-]{11}$/.test(config.id)){const frame=el('iframe');frame.src=`https://www.youtube-nocookie.com/embed/${config.id}`;frame.title='Sustentación de FlowDesk';frame.loading='lazy';frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';frame.allowFullscreen=true;target.append(frame,link('Abrir video en YouTube',`https://www.youtube.com/watch?v=${config.id}`,'text-link'));}else if(config.type==='mp4'&&/^assets\/media\/[A-Za-z0-9_-]+\.mp4$/.test(config.path)){const v=el('video');v.controls=true;v.preload='metadata';v.src=config.path;target.append(v,link('Abrir archivo de video',config.path,'text-link'));}else{target.append(el('p','La sustentación se incorporará al sitio tras su grabación.','muted'));}}}
export function init({storage=window.localStorage,params=new URLSearchParams(location.search),navigate=url=>location.assign(url),confirmDelete=()=>window.confirm('¿Eliminar esta solicitud? Esta acción no se puede deshacer.'),video=videoConfig}={}){
 const store=createStore(storage),page=document.body.dataset.page;
 renderVideo(video);
 const nav=$('#nav-toggle'), navigation=$('#navigation'), main=$('#contenido');
 if(nav && navigation){
  const setMenu=open=>{nav.setAttribute('aria-expanded',String(open));navigation.classList.toggle('open',open);};
  nav.addEventListener('click',()=>setMenu(nav.getAttribute('aria-expanded')!=='true'));
  document.addEventListener('keydown',e=>{if(e.key==='Escape' && nav.getAttribute('aria-expanded')==='true' && (navigation.contains(document.activeElement)||document.activeElement===nav)){setMenu(false);nav.focus();e.preventDefault();}});
  const mobile=window.matchMedia('(max-width:720px)');
  mobile.addEventListener('change',e=>{if(e.matches){if(navigation.contains(document.activeElement))nav.focus();setMenu(false);}});
 }
 const skip=$('.skip');if(skip&&main)skip.addEventListener('click',()=>{main.focus();});
 try{
 if(page==='home'){
 const records=store.list(),m=metrics(records);for(const key of Object.keys(m))$(`[data-metric="${key}"]`).textContent=m[key];rows($('#recent'),filterRequests(records).slice(0,4));
 for(const [key,count] of [['Pendientes',m.pending],['En análisis',m.analysis],['Finalizadas',m.done]]){const wrap=el('div',undefined,'bar-row'),top=el('div',undefined,'bar-label'),bar=el('div',undefined,'bar-track'),fill=el('span',undefined,'bar-fill');top.append(el('span',key),el('strong',`${count} · ${m.total?Math.round(count/m.total*100):0}%`));fill.style.width=(m.total?count/m.total*100:0)+'%';bar.append(fill);wrap.append(top,bar);$('#distribution').append(wrap);}
 }else if(page==='new'){
 const form=$('#request-form'),draft=store.getDraft()||{},category=params.get('category');setupForm(form,{...draft,...(categories.includes(category)?{category}:{})});form.addEventListener('submit',e=>{e.preventDefault();const result=validate(dataFrom(form));if(!showErrors(form,result.errors)){announce('Revisa los campos señalados antes de continuar.', true, false);return;}try{store.setDraft(result.data);navigate('resumen.html');}catch(err){announce('No se pudo guardar el borrador: '+err.message,true);}});
 }else if(page==='review'){
 const draft=store.getDraft();if(!draft||!validate(draft).valid){$('#review-content').hidden=true;$('#no-draft').hidden=false;}else{summary($('#review-data'),draft);$('#confirm-request').addEventListener('click',e=>{e.currentTarget.disabled=true;try{const latest=store.getDraft();if(!latest||!validate(latest).valid)throw Error('No hay un borrador válido.');const record=store.create(latest);store.clearDraft();navigate('detalle-solicitud.html?id='+encodeURIComponent(record.id)+'&created=1');}catch(err){announce(err.message,true);e.currentTarget.disabled=false;}});}
 }else if(page==='list'){
 fillSelect($('#filter-status'),statuses,'Todos los estados');fillSelect($('#filter-priority'),priorities,'Todas las prioridades');const draw=()=>{const result=filterRequests(store.list(),{search:$('#search').value,status:$('#filter-status').value,priority:$('#filter-priority').value,sort:$('#sort').value});rows($('#requests'),result);$('#result-count').textContent=`${result.length} de ${store.list().length} solicitudes`;};for(const id of ['search','filter-status','filter-priority','sort'])$('#'+id).addEventListener(id==='search'?'input':'change',draw);$('#reset-filters').addEventListener('click',()=>{$('#search').value='';$('#filter-status').value='';$('#filter-priority').value='';$('#sort').value='recent';draw();});draw();if(params.get('deleted')==='1')announce('Solicitud eliminada.');
 }else if(page==='detail'){
 const id=params.get('id')||'FD-001',form=$('#edit-form');let record=store.get(id);if(!record){$('#detail-content').hidden=true;$('#not-found').hidden=false;return;}
 const draw=()=>{$('#record-title').textContent=record.title;$('#record-id').textContent=record.id;const badge=$('#record-status');badge.textContent=record.status;badge.className='status '+statusClass(record.status);summary($('#record-data'),record);$('#updated').textContent=date(record.updatedAt);$('#history').replaceChildren(...[...record.history].reverse().map(h=>{const item=el('li');item.append(el('strong',h.text),el('small',date(h.at),'muted'));return item;}));setupForm(form,record);fillSelect(form.elements.status,statuses);form.elements.status.value=record.status;};draw();if(params.get('created')==='1')announce('Solicitud '+record.id+' registrada correctamente.');$('#edit-toggle').addEventListener('click',()=>{form.hidden=!form.hidden;$('#edit-toggle').setAttribute('aria-expanded',String(!form.hidden));if(!form.hidden)form.elements.title.focus();});$('#cancel-edit').addEventListener('click',()=>{draw();showErrors(form,{});form.hidden=true;$('#edit-toggle').setAttribute('aria-expanded','false');$('#edit-toggle').focus();});form.addEventListener('submit',e=>{e.preventDefault();const input=dataFrom(form),result=validate(input);if(!showErrors(form,result.errors)){announce('Revisa los datos de la solicitud.', true, false);return;}try{record=store.update(id,result.data,input.status);draw();form.hidden=true;$('#edit-toggle').setAttribute('aria-expanded','false');announce('Cambios guardados.');}catch(err){announce(err.message,true);}});$('#delete-request').addEventListener('click',()=>{if(confirmDelete()){try{store.remove(id);navigate('mis-solicitudes.html?deleted=1');}catch(err){announce(err.message,true);}}});
 }
 }catch(err){announce('No se pudo acceder a los datos de este navegador. '+err.message,true);}
}
