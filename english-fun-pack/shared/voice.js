// Shared voice for English Fun Pack games.
//
// speak(text) first tries a recorded file: audio/<slug>.mp3 next to the game
// (e.g. "I have a dog." -> audio/i-have-a-dog.mp3). If there is no file,
// it falls back to the nicest English voice the browser has.

const Voice = (() => {
  // Most natural voices first (Edge "Natural/Online", Chrome "Google", Apple "Samantha")
  const PREFERRED = [/natural/i, /online/i, /google us english/i, /samantha/i, /aria|jenny|ava|emma/i, /google/i];
  let voice = null;
  let current = null;
  const missing = new Set();

  function pickVoice() {
    if (!window.speechSynthesis) return;
    const all = speechSynthesis.getVoices().filter(v => /^en[-_]US/i.test(v.lang));
    const list = all.length ? all : speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
    for (const re of PREFERRED) {
      const v = list.find(v => re.test(v.name));
      if (v) { voice = v; return; }
    }
    voice = list[0] || null;
  }
  if (window.speechSynthesis) {
    pickVoice();
    speechSynthesis.addEventListener('voiceschanged', pickVoice);
  }

  function slug(text) {
    return text.toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  function stop() {
    if (current) { current.pause(); current = null; }
    if (window.speechSynthesis) speechSynthesis.cancel();
  }

  function tts(text) {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'en-US';
    u.rate = 0.9;
    if (voice) u.voice = voice;
    speechSynthesis.speak(u);
  }

  function speak(text) {
    stop();
    // strip emoji and symbols the voice shouldn't read
    const clean = text.replace(/[^\w\s'’?.,!]/g, '').replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const name = slug(clean);
    if (missing.has(name)) { tts(clean); return; }
    const a = new Audio(`audio/${name}.mp3`);
    current = a;
    a.onerror = () => { missing.add(name); if (current === a) { current = null; tts(clean); } };
    a.play().catch(() => {});
  }

  return { speak, stop, slug };
})();
