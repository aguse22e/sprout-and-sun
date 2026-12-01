// Sounds only, all synthesised with WebAudio: no audio files, no network. A tiny
// helper plays a short note; each game sound is a few notes in a row.

export function createSound() {
  let context = null;
  let muted = false;

  function ensure() {
    if (!context) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        context = new AC();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function note(freq, at, dur, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + at + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  function droplet(at) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(900, ctx.currentTime + at);
    osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + at + 0.08);
    amp.gain.setValueAtTime(0.0001, ctx.currentTime + at);
    amp.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.1);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + 0.12);
  }

  return {
    plant() {
      note(220, 0, 0.12, 'triangle', 0.18);
      note(330, 0.07, 0.14, 'triangle', 0.14);
    },
    water() {
      droplet(0);
      droplet(0.09);
      droplet(0.18);
      droplet(0.27);
    },
    harvest() {
      note(523, 0, 0.12, 'sine', 0.18);
      note(659, 0.08, 0.12, 'sine', 0.18);
      note(784, 0.16, 0.2, 'sine', 0.2);
    },
    day() {
      note(392, 0, 0.18, 'sine', 0.14);
      note(523, 0.14, 0.22, 'sine', 0.14);
    },
    over() {
      note(523, 0, 0.16, 'triangle', 0.16);
      note(659, 0.14, 0.16, 'triangle', 0.16);
      note(784, 0.28, 0.3, 'triangle', 0.18);
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
