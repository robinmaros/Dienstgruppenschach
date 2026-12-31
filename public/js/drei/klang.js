// Steingeräusche, live erzeugt: Schleifen, Hieb und Zerbersten
let A, laut = false, R;
export const ton = {
  an(ja) { laut = ja; if (laut) { A ||= new (window.AudioContext || window.webkitAudioContext)(); A.resume(); if (!R) { R = A.createBuffer(1, A.sampleRate * 2, A.sampleRate); const d = R.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; } } },
  rausch(ab, dauer, f0, f1, g, art = 'lowpass', Q = 1) { if (!laut || document.hidden) return; const t = A.currentTime + ab, s = A.createBufferSource(), f = A.createBiquadFilter(), v = A.createGain(); s.buffer = R; s.loop = true; f.type = art; f.Q.value = Q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + dauer); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + .012); v.gain.exponentialRampToValueAtTime(.001, t + dauer); s.connect(f).connect(v).connect(A.destination); s.start(t, Math.random()); s.stop(t + dauer + .05); },
  schleif(d) { this.rausch(0, d + .15, 260, 150, .5, 'bandpass', .8); this.rausch(0, d, 900, 500, .06, 'bandpass', 2); },
  hieb() { this.rausch(0, .22, 700, 2600, .12, 'bandpass', 1.5); },
  bruch() { this.rausch(0, .5, 2600, 180, .9); this.rausch(0, .9, 130, 45, 1); for (let i = 0; i < 9; i++) this.rausch(.12 + Math.random() * .8, .05 + Math.random() * .08, 900 + Math.random() * 1800, 500, .16 * (1 - i / 12), 'bandpass', 5); },
  plumps(g = .5) { this.rausch(0, .3, 190, 50, g); },
};
