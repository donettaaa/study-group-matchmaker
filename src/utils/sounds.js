// src/utils/sounds.js
// Small WebAudio-based sound helpers — no files required.

function makeCtx(){
  try { return new (window.AudioContext || window.webkitAudioContext)(); }
  catch(e){ return null; }
}

export function playClick(){
  const ctx = makeCtx();
  if(!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "square";
  o.frequency.value = 880;
  g.gain.value = 0.03;
  o.connect(g); g.connect(ctx.destination);
  o.start();
  setTimeout(()=>{ o.frequency.value = 720; }, 60);
  setTimeout(()=>{ o.stop(); ctx.close(); }, 160);
}

export function playHover(){
  const ctx = makeCtx();
  if(!ctx) return;
  const o = ctx.createOscillator(); const g = ctx.createGain();
  o.type = "sine"; o.frequency.value = 660; g.gain.value = 0.02;
  o.connect(g); g.connect(ctx.destination);
  o.start();
  setTimeout(()=>{ o.stop(); ctx.close(); }, 90);
}

export function playSuccess(){
  const ctx = makeCtx();
  if(!ctx) return;
  // quick triad
  const freqs = [720, 540, 880];
  const total = 420;
  freqs.forEach((f, i) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = "sine"; o.frequency.value = f; g.gain.value = 0.02 + i*0.01;
    o.connect(g); g.connect(ctx.destination);
    const start = i * 80;
    setTimeout(()=> o.start(), start);
    setTimeout(()=>{ o.stop(); }, start + (total - i*60));
  });
  setTimeout(()=> ctx.close(), total + 200);
}
