import { insufficient, price } from '../games/wagers.js';
import { GUESTS } from './guests.js';
import { ACTIVITY } from './schedule.js';
import './guestbook.css';
import { names } from '../games/matches.js';
import { CHARACTERS } from './characters.js';
import { fullName } from './feelings.js';
import { LAYERS } from './memory.js';

export function createGuestbook(npcs,player,physics,onExit,invites,feelings,clock,omens,rumors) {
  const memory=feelings.memory;
  const known=id=>memory.of(id).heard>=2;
  const record=id=>{const m=memory.of(id);return m.won+m.lost?`Aranızdaki maçlar: sen ${m.lost}, o ${m.won}`:'Henüz oynamadınız';};
  const hearts=id=>'♥'.repeat(Math.min(5,memory.of(id).trust))+'♡'.repeat(Math.max(0,5-memory.of(id).trust));
  const view=document.createElement('section');
  view.id='guestbook';
  view.hidden=true;
  document.body.append(view);
  let current=null;
  let options=[], asks=[];
  function invite(index) {
    const option=options[index];
    if(!option) return;
    const {guest,venue}=option;
    if(!invites.candidates(venue).includes(guest)) {
      if(current) current.talking=false;
      current=null;
      return showInvites(venue);
    }
    if(!invites.start(guest,venue)) {
      view.querySelector('p').textContent=insufficient;
      return;
    }
    close(true);
  }
  function showInvites(venue) {
    player.keys.clear();
    document.body.classList.add('meeting');
    view.hidden=false;
    view.className='directory';
    options=invites.candidates(venue).map(guest=>({guest,venue}));
    view.innerHTML=`<article><header><h2>${names[venue.type]} · Davet</h2><button data-close>V · Kapat</button></header>
      <p>${options.length?'Yakındaki misafirlerden birini seç. Kişi başı '+price+' nakit. Kazanan potu alır, beraberlikte para iade edilir.':'Şu anda yakında müsait misafir yok. '+invites.availability(venue)}</p>
      <nav>${options.map(({guest},i)=>`<button data-invite="${i}">${i+1} · ${guest.name} — ${guest.favorite===names[venue.type]?'★ Favori oyunu':'Favorisi '+guest.favorite}</button>`).join('')}</nav></article>`;
    if(document.pointerLockElement) document.exitPointerLock();
  }
  const doing=g=>{const act=npcs.list.find(n=>n.id===g.id)?.act;return !act||act==='home'?g.location:ACTIVITY[act];};

  function nearby() {
    if(player.fly) return;
    const p=player.pos;
    let closest, distance=2.55;
    for(const n of npcs.list) {
      if(!CHARACTERS[n.id] || n.asleep || !n.root.visible || Math.abs(n.y-p.y)>.6) continue;
      const dx=n.root.position.x-p.x, dz=n.root.position.z-p.z;
      const d=Math.hypot(dx,dz);
      if(d>=distance || -dx*Math.sin(player.yaw)-dz*Math.cos(player.yaw)<d*.78) continue;
      let clear=true;
      for(let i=.1;i<d && clear;i+=.09) {
        for(const c of physics.near(p.x+dx*i/d,p.z+dz*i/d,.05)) {
          if(c!==n.col && c.y0<p.y+1.5 && c.y1>p.y+1.5) {clear=false;break;}
        }
      }
      if(clear) {closest=n;distance=d;}
    }
    return closest;
  }

  function open(person) {
    current=person;
    player.keys.clear();
    document.body.classList.add('meeting');
    view.hidden=false;
    view.className=person?'conversation':'directory';
    if(person) {
      person.talking=true;
      options=invites.choices(person).map(venue=>({guest:person,venue}));
      asks=omens.asks(person.id);
      view.innerHTML=`<article style="--accent:${person.colors?.[0]??'#b79863'}">
        <header><h2>${fullName(person)}</h2><small></small></header>
        <p></p><nav><button data-topic="0">1 · Selam</button>
        <button data-topic="1">2 · İlgi alanların?</button>
        <button data-topic="2">3 · Hangi oyunu seversin?</button>
        <button data-topic="3">4 · Nasılsın?</button>
        <button data-topic="4">5 · Dertleş</button>
        ${options.map(({venue},i)=>`<button data-invite="${i}">${6+i} · Davet et · ${names[venue.type]} · ${price}</button>`).join('')}
        ${asks.map(({label},i)=>`<button data-omen="${i}">${6+options.length+i} · ${label}</button>`).join('')}
        <button data-close>Q · Görüşürüz</button></nav><nav class="answers"></nav></article>`;
      layer=-1;
      memory.chat(person.id,Math.floor(clock.minutes/1440));
      topic(0);
      const slip=omens.slip(person.id);
      if(slip) view.querySelector('p').textContent=slip;
      feelings.voice(slip||view.querySelector('p').textContent);
    } else {
      view.innerHTML=`<article><header><h2>Misafir rehberi</h2><button data-close>N · Kapat</button></header>
        <p>Bir misafire yaklaş ve ona bakarak Q tuşuna bas. Konuştukça ve birlikte oynadıkça yakınlaşır, sana daha çok şey anlatırlar.</p>
        <div class="roster">${clock.hour>=3&&clock.hour<4?'<details style="--accent:#5a1410"><summary><small>000</small><strong>—</strong><span>Dolu</span><em>Aşağıda</em></summary><p>16 kişi</p></details>':''}${GUESTS.map(g=>`<details style="--accent:${g.colors[0]}">
          <summary><small>${g.room}</small><strong>${g.name}</strong><span>${doing(g)}</span><em>${g.favorite}</em></summary>
          <p>${g.style} · ${g.interests}<br>${g.voice}<br>${hearts(g.id)} · ${record(g.id)}${known(g.id)?'<br><b>'+CHARACTERS[g.id].secret+'</b>':''}</p>
        </details>`).join('')}</div></article>`;
    }
    if(document.pointerLockElement) document.exitPointerLock();
  }
  function topic(i) {
    if(!current) return;
    const c=CHARACTERS[current.id], id=current.id, answers=view.querySelector('.answers');
    answers.replaceChildren();
    let text=(current.lines??c.lines)[i];
    if(i===3) text=rumors.feel(id)||feelings.feel(current);
    if(i===4) {
      const open=memory.unlocked(id);
      if(layer+1>=c.story.length && layer>=0) layer=-1; // hepsi anlatıldı, baştan
      if(layer+1<open) {
        text=feelings.date(c.story[++layer]);
        memory.hear(id,layer+1);
        if(layer===1 && memory.of(id).answer<0) c.choice.forEach(([label],j)=>{
          const b=document.createElement('button');
          b.dataset.answer=j;
          b.textContent=(j?'9':'8')+' · '+label;
          answers.append(b);
        });
        else if(layer+1<open) text+=' (5 · Devam et)';
      } else {
        text='Biraz susar. Anlatacak gibi oluyor ama vazgeçiyor. (Bir maç yapın ya da başka bir gün yine uğra.)';
        layer=-1;
      }
    }
    view.querySelector('p').textContent=text;
    feelings.voice(text);
    const answering=!!answers.childElementCount; // 8 ve 9 o sırada dertleşmenin cevabıdır
    for(const b of view.querySelectorAll('[data-omen]')) b.hidden=answering;
    status();
    for(const button of view.querySelectorAll('[data-topic]'))
      button.setAttribute('aria-pressed',Number(button.dataset.topic)===i);
  }
  let layer=-1;
  function status() {
    const small=view.querySelector('header small');
    small.textContent=(current.room?'Oda '+current.room+' · ':'')+hearts(current.id)+' · '+record(current.id);
    small.title='Yakınlık';
  }
  function reply(j) {
    if(!view.querySelector('[data-answer="'+j+'"]')) return;
    memory.answer(current.id,j);
    view.querySelector('.answers').replaceChildren();
    for(const b of view.querySelectorAll('[data-omen]')) b.hidden=false;
    view.querySelector('p').textContent=CHARACTERS[current.id].choice[j][1];
    feelings.hush();
    status();
  }
  function ask(i) {
    if(!current || !asks[i]) return;
    layer=-1;
    view.querySelector('.answers').replaceChildren();
    view.querySelector('p').textContent=omens.answer(current.id,asks[i].kind);
    feelings.hush();
    for(const button of view.querySelectorAll('[data-topic]')) button.setAttribute('aria-pressed','false');
  }
  function close(invited=false) {
    if(current) feelings.hush();
    if(current && !invited) current.talking=false;
    current=null;
    options=[];
    view.hidden=true;
    document.body.classList.remove('meeting');
    onExit();
  }
  view.onclick=e=>{
    if(e.target.hasAttribute('data-close') || e.target===view) close();
    else if(e.target.hasAttribute('data-invite')) invite(+e.target.dataset.invite);
    else if(e.target.hasAttribute('data-omen')) ask(+e.target.dataset.omen);
    else if(e.target.hasAttribute('data-answer')) reply(+e.target.dataset.answer);
    else if(e.target.hasAttribute('data-topic')) topic(+e.target.dataset.topic);
  };
  function key(code) {
    if(code==='Escape'||code==='KeyV'||code===(current?'KeyQ':'KeyN')) close();
    else if(current && /^Digit[1-5]$/.test(code)) topic(Number(code.at(-1))-1);
    else if(current && /^Digit[89]$/.test(code) && view.querySelector('[data-answer]')) reply(Number(code.at(-1))-8);
    else if(current && /^Digit[6-9]$/.test(code) && asks[Number(code.at(-1))-6-options.length]) ask(Number(code.at(-1))-6-options.length);
    else if(/^Digit[1-9]$/.test(code)) invite(Number(code.at(-1))-(current?6:1));
  }
  return {get active(){return !view.hidden;},get talk(){return current?.id??null;},nearby,open,key,showInvites};
}
