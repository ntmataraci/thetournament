import { insufficient, price } from '../games/wagers.js';
import { GUESTS } from './guests.js';
import { ACTIVITY } from './schedule.js';
import './guestbook.css';
import { names } from '../games/matches.js';

export function createGuestbook(npcs,player,physics,onExit,invites) {
  const view=document.createElement('section');
  view.id='guestbook';
  view.hidden=true;
  document.body.append(view);
  let current=null;
  let options=[];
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
      if(!n.room || n.asleep || !n.root.visible || Math.abs(n.y-p.y)>.6) continue;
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
      view.innerHTML=`<article style="--accent:${person.colors[0]}">
        <header><h2>${person.name}</h2><small>Oda ${person.room}</small></header>
        <p></p><nav><button data-topic="0">1 · Selam</button>
        <button data-topic="1">2 · İlgi alanların?</button>
        <button data-topic="2">3 · Hangi oyunu seversin?</button>
        ${options.map(({venue},i)=>`<button data-invite="${i}">${4+i} · Davet et · ${names[venue.type]} · ${price}</button>`).join('')}
        <button data-close>Q · Görüşürüz</button></nav></article>`;
      topic(0);
    } else {
      view.innerHTML=`<article><header><h2>Misafir rehberi</h2><button data-close>N · Kapat</button></header>
        <p>Bir misafire yaklaş ve ona bakarak Q tuşuna bas.</p>
        <div class="roster">${GUESTS.map(g=>`<details style="--accent:${g.colors[0]}">
          <summary><small>${g.room}</small><strong>${g.name}</strong><span>${doing(g)}</span><em>${g.favorite}</em></summary>
          <p>${g.style} · ${g.interests}<br>${g.voice}</p>
        </details>`).join('')}</div></article>`;
    }
    if(document.pointerLockElement) document.exitPointerLock();
  }
  function topic(i) {
    if(!current) return;
    view.querySelector('p').textContent=current.lines[i];
    for(const button of view.querySelectorAll('[data-topic]'))
      button.setAttribute('aria-pressed',Number(button.dataset.topic)===i);
  }
  function close(invited=false) {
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
    else if(e.target.hasAttribute('data-topic')) topic(+e.target.dataset.topic);
  };
  function key(code) {
    if(code==='Escape'||code==='KeyV'||code===(current?'KeyQ':'KeyN')) close();
    else if(current && /^Digit[123]$/.test(code)) topic(Number(code.at(-1))-1);
    else if(/^Digit[1-9]$/.test(code)) invite(Number(code.at(-1))-(current?4:1));
  }
  return {get active(){return !view.hidden;},nearby,open,key,showInvites};
}
