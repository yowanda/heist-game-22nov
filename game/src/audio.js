/* audio.js — tiny WebAudio synth for heist sounds. No audio files,
   everything is generated, so the game stays fully offline. */
(function () {
  "use strict";
  var ctx = null, muted = false;

  function ensure() {
    if (!ctx) {
      try {
        var AC = window.AudioContext || window.webkitAudioContext;
        if (AC) ctx = new AC();
      } catch (e) { ctx = null; }
    }
    if (ctx && ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    var c = ensure();
    if (!c) return;
    var t = c.currentTime;
    var o = c.createOscillator(), g = c.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  var SFX = {
    unlock: function () { ensure(); },
    pickup: function () { tone(880, 0.09, "sine", 0.07); setTimeout(function () { tone(1318, 0.12, "sine", 0.07); }, 70); },
    coin: function () { tone(1567, 0.07, "triangle", 0.06); },
    smoke: function () { tone(220, 0.35, "sawtooth", 0.04, 90); },
    emp: function () { tone(1200, 0.25, "square", 0.05, 120); },
    tumbler: function () { tone(660, 0.06, "square", 0.06); },
    tumblerBad: function () { tone(180, 0.22, "sawtooth", 0.07); },
    vaultOpen: function () { tone(523, 0.12, "sine", 0.07); setTimeout(function () { tone(659, 0.12, "sine", 0.07); }, 110); setTimeout(function () { tone(784, 0.2, "sine", 0.08); }, 220); },
    spotted: function () { tone(440, 0.14, "square", 0.06, 660); },
    alarm: function () { tone(980, 0.16, "square", 0.05); setTimeout(function () { tone(740, 0.16, "square", 0.05); }, 180); },
    caught: function () { tone(392, 0.2, "sawtooth", 0.08, 196); setTimeout(function () { tone(311, 0.3, "sawtooth", 0.08, 155); }, 200); },
    win: function () {
      var notes = [523, 659, 784, 1046];
      notes.forEach(function (n, i) { setTimeout(function () { tone(n, 0.22, "triangle", 0.08); }, i * 130); });
    },
    click: function () { tone(700, 0.05, "square", 0.04); },
    safe: function () { tone(1046, 0.1, "sine", 0.06); setTimeout(function () { tone(1568, 0.16, "sine", 0.06); }, 90); }
  };

  window.HALCYON_AUDIO = {
    sfx: SFX, unlock: SFX.unlock,
    toggleMute: function () { muted = !muted; return muted; },
    isMuted: function () { return muted; }
  };
})();
