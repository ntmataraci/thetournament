import './volume.css';

const ROWS = [['all', 'Genel'], ['speech', 'Konuşma'], ['music', 'Müzik'], ['effects', 'Efekt'], ['ambient', 'Ortam']];
// Menüdeki ses ayarları. Kaydırıcı bırakılınca o türden kısa bir örnek çalar.
export function createVolume(audio, { speech, onMute }) {
  const box = document.createElement('section'); box.id = 'sound';
  box.innerHTML = '<header><h2>Ses</h2><button type="button">Sesi kapat</button></header>' + ROWS.map(([id, name]) =>
    `<label><span>${name}</span><input type="range" min="0" max="100" step="5" data-id="${id}"><output></output></label>`).join('');
  document.getElementById('actions').after(box);
  const mute = box.querySelector('button');
  function refresh() {
    for (const input of box.querySelectorAll('input')) { input.value = Math.round(audio.level(input.dataset.id) * 100); input.nextElementSibling.textContent = '%' + input.value; }
    mute.textContent = audio.muted ? 'Sesi aç' : 'Sesi kapat'; mute.setAttribute('aria-pressed', String(audio.muted));
  }
  box.oninput = e => { audio.setLevel(e.target.dataset.id, e.target.valueAsNumber / 100); e.target.nextElementSibling.textContent = '%' + e.target.value; };
  box.onchange = e => { const id = e.target.dataset.id; audio.preview(id); if (id === 'speech' && !audio.muted) speech(); };
  mute.onclick = () => { audio.toggleMute(); refresh(); onMute(audio.muted); };
  refresh();
  return { refresh };
}
