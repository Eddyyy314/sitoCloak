const locales = ['en','it','fr','es','de'];
const $ = selector => document.querySelector(selector);
const all = selector => [...document.querySelectorAll(selector)];
const tx = key => copy[key][locales.indexOf(document.documentElement.lang)];
function language(value) {
  document.documentElement.lang = locales.includes(value) ? value : 'en';
  $('#language').value = document.documentElement.lang;
  $('#lang-short').textContent = document.documentElement.lang.toUpperCase();
  all('[data-t]').forEach(node => node.textContent=tx(node.dataset.t));
  all('[data-label]').forEach(node=>node.setAttribute('aria-label',tx(node.dataset.label)));
  all('[data-placeholder]').forEach(node=>{
    node.placeholder=tx(node.dataset.placeholder);
    node.setAttribute('aria-label',node.placeholder);
  });
  all('[data-example]').forEach(node=>{
    node.replaceChildren();
    for(const part of tx('line').split(/(\{name\}|\{email\})/)){
      if(part[0]!=='{'){node.append(part);continue;}
      const mark=document.createElement('mark'), name=part==='{name}';
      mark.textContent=node.dataset.example==='before' ? (name?'Mario Rossi':'mario@example.com') : (name?'[NAME_01]':'[EMAIL_01]');
      node.append(mark);
    }
  });
  $('#prompts').replaceChildren(...['explore','formats','cost'].map(key=>{
    const button=document.createElement('button');button.textContent=tx(key);return button;
  }));
  $('#mb').setAttribute('aria-label',tx('menu'));
  for(const status of all('[data-status]')) status.textContent=tx(status.dataset.status);
  document.dispatchEvent(new Event('cloak-language'));
}
function route(focus) {
  const requested=location.hash.slice(1);
  const target=({'top':'home','example':'technology','demo':'technology'})[requested] || requested;
  const views=all('main>.view');
  const current=views.find(view=>view.id===target)||views[0];
  document.body.classList.toggle('on-home',current.id==='home');
  views.forEach(view=>view.hidden=view!==current && !(current.id==='home' && view.id==='contact'));
  all('nav a').forEach(link=>{
    if(link.hash==='#'+current.id) link.setAttribute('aria-current','page');
    else link.removeAttribute('aria-current');
  });
  document.title='Cloak · '+tx(current.id==='home'?'explore':current.id);
  $('#nv').classList.remove('open');$('#mb').setAttribute('aria-expanded','false');
  if(focus) current.focus({preventScroll:true});
  window.scrollTo({top:0,behavior:'instant'});
}
let saved='en';try{saved=localStorage.getItem('cloak_site_language')||'en';}catch{}
language(saved);route(false);
$('#language').onchange=e=>{
  language(e.target.value);
  try{localStorage.setItem('cloak_site_language',e.target.value);}catch{}
  route(false);
};
window.addEventListener('hashchange',()=>route(true));
$('#mb').onclick=()=>$('#mb').setAttribute('aria-expanded',$('#nv').classList.toggle('open'));
function status(node,key){node.dataset.status=key;node.textContent=tx(key);}
async function api(url,data) {
  const response=await fetch(url,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
  const result=await response.json();
  if(!response.ok||!result.ok) throw new Error(String(response.status));
  return result;
}
$('#cf').onsubmit=async event=>{
  event.preventDefault();
  const form=event.currentTarget, button=form.querySelector('button'), data=new FormData(form);
  if(button.disabled)return;
  button.disabled=true;status($('#result'),'sending');
  try{
    await api('/enquiries',{name:data.get('n'),email:data.get('e'),company:data.get('c'),message:data.get('m'),consent:data.has('pv')});
    status($('#result'),'received');form.reset();
  }catch{status($('#result'),'error');}finally{button.disabled=false;}
};
let token='';
try{$('#login').elements.code.value=localStorage.getItem('cloak_access_code')||'';}catch{}
async function historyFor(code){
  const result=await api('/chat/'+encodeURIComponent(code));
  $('.chatlog').replaceChildren(...result.messages.map(item=>{
    const row=document.createElement('p');
    row.textContent=item.text;
    row.classList.toggle('mine',item.sender==='cliente');return row;
  }));
  $('.chatlog').scrollTop=$('.chatlog').scrollHeight;
}
$('#login').onsubmit=async event=>{
  event.preventDefault();
  const code=event.currentTarget.elements.code.value.trim();
  try{
    await historyFor(code);token=code;$('#login').hidden=true;$('#client').hidden=false;
    $('#feedback').textContent='';delete $('#feedback').dataset.status;
  }catch(error){status($('#feedback'),error.message==='403'?'invalid':'error');}
};
$('#reply').onsubmit=async event=>{
  event.preventDefault();
  const form=event.currentTarget, button=form.querySelector('button');
  const message=form.elements.message.value.trim();if(!message||button.disabled)return;
  button.disabled=true;
  try{
    await api('/chat',{access_token:token,message});form.reset();await historyFor(token);
    $('#feedback').textContent='';delete $('#feedback').dataset.status;
  }catch{status($('#feedback'),'error');}finally{button.disabled=false;}
};
