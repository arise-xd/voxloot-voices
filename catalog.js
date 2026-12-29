'use strict';
(() => {
 const $=id=>document.getElementById(id);
 const audio=$('audio'), holder=$('voices'), wave=$('wave');
 const paths={play:'M6 3l15 9-15 9z', pause:'M5 4h5v16H5z M14 4h5v16h-5z',copy:'M5 2h11v2H6v12H4V3a1 1 0 0 1 1-1z M9 6h11v16H8V7a1 1 0 0 1 1-1z M10 8v12h8V8z'};
 const tint=['#c9fa78','#b7abff','#fac879','#ff9eae','#8de3e0','#c5c6e8','#e7b6f1','#a3ccff'];
 const svgIcon=kind=>{const s=document.createElementNS('http://www.w3.org/2000/svg','svg'),p=document.createElementNS(s.namespaceURI,'path');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');p.setAttribute('d',paths[kind]);s.append(p);return s;};
 const el=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
 let rows=[], categories=[], selected=null, filter='', loaded='', noticeTimer=0, playSerial=0;
 const sourceLink=(href,label)=>{let u;try{u=new URL(href);}catch{}if(!u||u.protocol!=='https:')return document.createTextNode(label);let a=el('a',null,label);a.href=u.href;a.rel='noopener noreferrer';a.target='_blank';return a;};
 const tof=n=>{const s=Math.floor(Math.max(0,Number(n)||0));return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');};
 const normalize=s=>String(s??'').toLocaleLowerCase('ru').replace(/ё/g,'е').trim();
 const showNotice=t=>{clearTimeout(noticeTimer);$('toast').hidden=false;$('toast').textContent=t;noticeTimer=setTimeout(()=>{$('toast').hidden=true;},3100);};
 const cards=new Map(), chips=new Map();
 function isPlaying(){return selected&&loaded===selected.audio&&!audio.paused&&!audio.ended;}
 function updateBtns(){const playing=isPlaying();for(const [id,card] of cards){const is=selected&&id===selected.id, b=card.querySelector('.listen');const on=!!(playing&&is);
   card.classList.toggle('is-selected',!!is);b.classList.toggle('playing',on);b.setAttribute('aria-pressed',String(on));const kind=on?'pause':'play';if(b.dataset.icon!==kind){b.replaceChildren(svgIcon(kind),document.createTextNode(on?'Пауза':'Слушать'));b.dataset.icon=kind;}}
   $('deckPlay').replaceChildren(svgIcon(playing?'pause':'play'));$('deckPlay').setAttribute('aria-label',(playing?'Пауза: ':'Послушать: ')+(selected?.name??''));}
 function progress(){if(!selected)return;const cur=loaded===selected.audio&&audio.currentTime?audio.currentTime:0;
   $('deckTime').textContent=cur>0?tof(cur)+' / '+tof(selected.duration):tof(selected.duration);
   const ratio=Math.min(1,cur/Math.max(.1,selected.duration));[...wave.children].forEach((w,i)=>w.classList.toggle('heard',i<Math.round(ratio*wave.children.length)));}
 function select(v){if(selected?.audio===v.audio)return;selected=v;$('deckCategory').textContent=v.category;$('deckName').textContent=v.name;$('deckCmd').textContent='!voice '+v.id;
    wave.replaceChildren(...v.wave.map(level=>{const b=el('i');b.style.height=Math.max(4,level)+'%';return b;}));updateBtns();progress();}
 async function listen(v){const serial=++playSerial;if(selected?.audio===v.audio&&isPlaying()){audio.pause();return;}if(loaded!==v.audio){audio.pause();loaded=v.audio;audio.src=v.audio;}select(v);
   try{await audio.play();}catch(e){if(serial===playSerial&&e?.name!=='AbortError')showNotice('Не удалось воспроизвести пример. Проверь соединение и попробуй ещё раз.');}updateBtns();}
 async function copy(v,b){const t='!voice '+v.id;let ok=false;try{await navigator.clipboard.writeText(t);ok=true;}catch{const box=el('textarea');box.value=t;box.style.cssText='position:fixed;left:0;top:0;opacity:0';document.body.append(box);box.select();try{ok=document.execCommand('copy');}catch{}box.remove();b.focus();}
    if(ok){showNotice('Скопировано: '+t);return;}showNotice('Скопируй команду вручную: '+t);const code=cards.get(v.id)?.querySelector('.cmd');if(code){const range=document.createRange();range.selectNodeContents(code);const s=window.getSelection();s.removeAllRanges();s.addRange(range);}}
 function render(){const q=normalize($('query').value);let n=0;for(const v of rows){const match=(!filter||v.category===filter)&&(!q||v.search.includes(q));cards.get(v.id).hidden=!match;if(match)n++;}
   for(const [name,b] of chips){b.classList.toggle('active',name===filter);b.setAttribute('aria-pressed',String(name===filter));}
   $('count').textContent='Показано '+n+' из '+rows.length;$('no-results').hidden=n!==0;}
 function card(v,i){const c=el('article','voice'),head=el('div','card-head'),cat=el('span','card-cat'),sw=el('span','swatch');c.dataset.voice=v.id;sw.style.setProperty('--tint',tint[categories.indexOf(v.category)%tint.length]);sw.setAttribute('aria-hidden','true');cat.append(sw,document.createTextNode(v.category));head.append(cat,el('span','tagnum',String(i+1).padStart(2,'0')));
   const actions=el('div','actions'),b=el('button','action listen'),bc=el('button','action copy');b.type=bc.type='button';b.setAttribute('aria-label','Прослушивание: '+v.name);b.onclick=()=>listen(v);bc.setAttribute('aria-label','Скопировать команду !voice '+v.id);bc.append(svgIcon('copy'),document.createTextNode('Копировать'));bc.onclick=()=>copy(v,bc);actions.append(b);
   actions.append(bc);
   const identity = el('div','identity');const modelLabel=v.engine;
   identity.append(el('code','cmd','!voice '+v.id),el('span','model-label',(v.kind==='character'?'Персонаж':'Разговорный')+' · '+modelLabel));c.append(head,el('h3',null,v.name),identity);if(v.display_note){const note=el('p','model-note',v.display_note+' ');note.append(sourceLink(v.source_url,'Источник'));c.append(note);}c.append(actions);cards.set(v.id,c);return c;}
 function credits(sources){for(const s of sources){const p=el('p','source'), title=el('strong',null,s.label+'. ');p.append(title,document.createTextNode(s.credit+' '));for(const [i,l] of s.links.entries()){if(i)p.append(document.createTextNode(' · '));p.append(sourceLink(l.url,l.label));}$('sources').append(p);}}
 audio.onplay=audio.onpause=audio.onended=updateBtns;audio.ontimeupdate=progress;audio.onerror=()=>{updateBtns();};
 $('deckPlay').onclick=()=>{if(selected)listen(selected);};$('query').oninput=render;$('reset').onclick=()=>{filter='';$('query').value='';render();$('query').focus();};
 async function start(){const resp=await fetch('./voices.json',{cache:'no-cache'});if(!resp.ok)throw Error('catalog');const data=await resp.json();rows=data.voices;if(!rows.length)throw Error('empty');
   categories=[...new Set(rows.map(v=>v.category))];for(const k of ['',...categories]){const b=el('button','chip',k||'Все голоса');b.type='button';b.onclick=()=>{filter=k;render();};chips.set(k,b);$('filters').append(b);}
   for(const [i,v] of rows.entries()){v.search=normalize([v.id,v.name,v.category,v.engine,v.aliases??''].join(' '));holder.append(card(v,i));}credits(data.sources);render();select(rows[0]);$('deckPlay').disabled=false;
 }
 start().catch(()=>{$('count').textContent='Каталог не загрузился. Обнови страницу или попробуй позже.';});
})();
