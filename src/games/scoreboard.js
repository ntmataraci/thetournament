import './scoreboard.css';

// Bütün oyunların ortak skor tabelası
const esc = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
// rival tek ad ya da ad listesi (üç kişilik maç).
// Maç tabelası. turn: sırası gelen, notes: adın altındaki kısa not, low: az olan önde (golf)
export function versus({ rival, points, title, detail = '', turn = null, colors, notes = [], low = false, show = String }) {
  const best = low ? Math.min(...points) : Math.max(...points), ahead = points.filter(p => p === best).length > 1 ? -1 : points.indexOf(best);
  const side = (name, i) => `<span class="side${turn === i ? ' now' : ''}${ahead === i ? ' ahead' : ''}"><span class="who">${colors ? `<i style="background:${colors[i]}"></i>` : ''}${esc(name)}${notes[i] ? `<small>${esc(notes[i])}</small>` : ''}</span><b>${esc(show(points[i]))}</b></span>`;
  return `<span class="score">${side('Sen', 0)}<span class="mid"><strong>${esc(title)}</strong><small>${esc(detail)}</small></span>${[rival].flat().map((name, i) => side(name, i + 1)).join('')}</span>`;
}
// Tek kişilik masa: yan yana büyük sayılar. items: [ad, değer, 'up' | 'down']
export const tally = items => `<span class="score">${items.map(([name, value, tone = '']) => `<span class="cell ${tone}"><small>${esc(name)}</small><b>${esc(value)}</b></span>`).join('')}</span>`;
// Puanı artan tarafı bir an parlatır; memo önceki puanları tutar
export function flash(root, memo, points) {
  const old = memo.points; memo.points = points.slice(); if (!old) return;
  root.querySelectorAll('.side').forEach((el, i) => { if (points[i] > old[i]) el.classList.add('scored'); });
}
// Her karede çağrılan oyunlar için: yalnız değişince çizer
export function createBoard(el) {
  let last = ''; const memo = {};
  return { clear() { last = ''; memo.points = null; }, draw(html, points) { if (html === last) return; el.innerHTML = last = html; if (points) flash(el, memo, points); } };
}
