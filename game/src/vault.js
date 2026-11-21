/* vault.js — the vault-cracking minigame.
   Three tumblers. A needle sweeps back and forth; press SPACE to lock it
   inside the green zone. Three locks open the vault. A miss trips +15 alarm. */
(function () {
  "use strict";
  function createVault(zoneMul) {
    return {
      active: false, needle: 0, dir: 1, speed: 1.9,
      tumbler: 0, locked: [false, false, false],
      zones: [0.22, 0.55, 0.80], zoneHalf: 0.075 * (zoneMul || 1),
      flash: 0, flashGood: true, done: false
    };
  }
  function start(v) {
    v.active = true; v.done = false; v.tumbler = 0;
    v.locked = [false, false, false]; v.needle = 0; v.dir = 1; v.flash = 0;
  }
  function update(v, dt) {
    if (!v.active || v.done) return;
    v.needle += v.dir * v.speed * dt;
    if (v.needle >= 1) { v.needle = 1; v.dir = -1; }
    if (v.needle <= 0) { v.needle = 0; v.dir = 1; }
    if (v.flash > 0) v.flash -= dt;
  }
  // Returns "good" | "bad" | "done" | null
  function press(v) {
    if (!v.active || v.done) return null;
    var z = v.zones[v.tumbler];
    if (Math.abs(v.needle - z) <= v.zoneHalf) {
      v.locked[v.tumbler] = true;
      v.flash = 0.4; v.flashGood = true;
      window.HALCYON_AUDIO.sfx.tumbler();
      v.tumbler++;
      v.speed += 0.45;
      if (v.tumbler >= 3) { v.done = true; v.active = false; window.HALCYON_AUDIO.sfx.vaultOpen(); return "done"; }
      return "good";
    }
    v.flash = 0.5; v.flashGood = false;
    window.HALCYON_AUDIO.sfx.tumblerBad();
    return "bad";
  }
  window.HALCYON_VAULT = { createVault: createVault, start: start, update: update, press: press };
})();
