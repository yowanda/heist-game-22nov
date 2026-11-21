/* world.js — the living bank floor: guards, cameras, detection, tools,
   loot, vault/safe/terminal interactions and the alarm. Pure logic, no drawing. */
(function () {
  "use strict";
  var C = window.HALCYON_CONFIG;

  function rectsOverlap(ax, ay, ar, r) {
    return ax + ar > r.x && ax - ar < r.x + r.w && ay + ar > r.y && ay - ar < r.y + r.h;
  }
  function segHitsRect(x1, y1, x2, y2, r) {
    // segment vs rect: sample + slab test
    var dx = x2 - x1, dy = y2 - y1;
    var tmin = 0, tmax = 1;
    var axes = [
      { o: x1, d: dx, lo: r.x, hi: r.x + r.w },
      { o: y1, d: dy, lo: r.y, hi: r.y + r.h }
    ];
    for (var i = 0; i < 2; i++) {
      var a = axes[i];
      if (Math.abs(a.d) < 1e-9) { if (a.o < a.lo || a.o > a.hi) return false; }
      else {
        var t1 = (a.lo - a.o) / a.d, t2 = (a.hi - a.o) / a.d;
        if (t1 > t2) { var t = t1; t1 = t2; t2 = t; }
        if (t1 > tmin) tmin = t1;
        if (t2 < tmax) tmax = t2;
        if (tmin > tmax) return false;
      }
    }
    return true;
  }

  function createWorld(crewId, diffId) {
    var crew = C.CREWS[crewId] || C.CREWS.wren;
    var diff = C.DIFFS[diffId] || C.DIFFS.pro;
    var L = C.buildLevel();
    var guards = [];
    for (var i = 0; i < diff.guards; i++) {
      var g = L.guards[i];
      guards.push({
        id: g.id, x: g.x, y: g.y, waypoints: g.waypoints, wp: 1, pause: 0,
        pauseTime: g.pause, dir: 0, speed: C.GUARD_SPEED * diff.guardSpeed,
        state: "patrol", investigateX: 0, investigateY: 0, lastSeenX: 0, lastSeenY: 0,
        chaseT: 0, stuckT: 0
      });
    }
    var cameras = L.cameras.map(function (cam) {
      return { id: cam.id, x: cam.x, y: cam.y, base: cam.base, sweep: cam.sweep,
        speed: cam.speed * diff.camSweep, t: cam.id * 1.7, disabledUntil: 0 };
    });
    var loot = L.loot.map(function (l) {
      return { id: l.id, kind: l.kind, x: l.x, y: l.y, value: l.value, label: l.label, taken: false };
    });
    return {
      crew: crew, diff: diff, level: L,
      player: { x: L.playerSpawn.x, y: L.playerSpawn.y, dir: -Math.PI / 2, sneaking: false, moving: false, clickX: null, clickY: null },
      guards: guards, cameras: cameras, loot: loot,
      alarm: 0, peakAlarm: 0, timeLeft: diff.time, lootValue: 0, lootCount: 0,
      diamond: false, vaultOpen: false, vaultCracked: false,
      safeCracked: false, terminalUsed: false,
      smokes: C.SMOKES, coins: C.COINS, emps: C.EMPS,
      smokeClouds: [], coinTarget: null,
      interact: null, interactProgress: 0, interactKind: null,
      spotted: false, lockdown: false, caught: false, won: false,
      score: 0, rank: "", timeBonus: 0,
      toasts: [], elapsed: 0, events: []
    };
  }

  function toast(w, text, dur) {
    w.toasts.push({ text: text, t: dur || 2.2 });
    if (w.toasts.length > 3) w.toasts.shift();
  }

  function blocked(w, x, y, r) {
    var rects = w.level.walls.concat(w.level.cover);
    for (var i = 0; i < rects.length; i++) if (rectsOverlap(x, y, r, rects[i])) return true;
    return false;
  }

  function moveCircle(w, e, dx, dy, r) {
    var nx = e.x + dx;
    if (!blocked(w, nx, e.y, r)) e.x = nx;
    var ny = e.y + dy;
    if (!blocked(w, e.x, ny, r)) e.y = ny;
    e.x = Math.max(r + 2, Math.min(C.W - r - 2, e.x));
    e.y = Math.max(r + 2, Math.min(C.H - r - 2, e.y));
  }

  function losBlocked(w, x1, y1, x2, y2) {
    var rects = w.level.walls.concat(w.level.cover);
    for (var i = 0; i < rects.length; i++) {
      if (segHitsRect(x1, y1, x2, y2, rects[i])) return true;
    }
    return false;
  }

  function inCone(ox, oy, dir, range, half, px, py) {
    var dx = px - ox, dy = py - oy;
    var d = Math.sqrt(dx * dx + dy * dy);
    if (d > range || d < 1) return d < 1;
    var ang = Math.atan2(dy, dx), diff = ang - dir;
    while (diff > Math.PI) diff -= 2 * Math.PI;
    while (diff < -Math.PI) diff += 2 * Math.PI;
    return Math.abs(diff) <= half;
  }

  function inSmoke(w, x, y) {
    for (var i = 0; i < w.smokeClouds.length; i++) {
      var s = w.smokeClouds[i];
      var dx = x - s.x, dy = y - s.y;
      if (dx * dx + dy * dy < s.r * s.r) return true;
    }
    return false;
  }

  function nearestGuard(w, x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < w.guards.length; i++) {
      var g = w.guards[i];
      var dx = g.x - x, dy = g.y - y, d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = g; }
    }
    return best;
  }

  function throwCoin(w, x, y) {
    if (w.coins <= 0) { toast(w, "No coins left!"); return; }
    w.coins--; w.coinTarget = { x: x, y: y, t: 0 };
    window.HALCYON_AUDIO.sfx.coin();
    var g = nearestGuard(w, x, y);
    if (g) { g.state = "investigate"; g.investigateX = x; g.investigateY = y; }
    toast(w, "Coin tossed — a guard goes to look…");
  }

  function useSmoke(w) {
    if (w.smokes <= 0) { toast(w, "No smoke bombs left!"); return; }
    w.smokes--;
    w.smokeClouds.push({ x: w.player.x, y: w.player.y, r: 95, t: 6 });
    window.HALCYON_AUDIO.sfx.smoke();
    toast(w, "Smoke! You are hidden inside the cloud.");
  }

  function useEmp(w) {
    if (w.emps <= 0) { toast(w, "No EMP left!"); return; }
    w.emps--;
    var now = w.elapsed;
    for (var i = 0; i < w.cameras.length; i++) w.cameras[i].disabledUntil = now + 12;
    w.alarm = Math.min(100, w.alarm + 8);
    window.HALCYON_AUDIO.sfx.emp();
    toast(w, "EMP! All cameras blind for 12s (+8 alarm).");
  }

  function dist(x1, y1, x2, y2) { var dx = x2 - x1, dy = y2 - y1; return Math.sqrt(dx * dx + dy * dy); }

  function updateGuards(w, dt) {
    var p = w.player;
    for (var i = 0; i < w.guards.length; i++) {
      var g = w.guards[i];
      var tx = 0, ty = 0, speed = g.speed;
      if (g.state === "patrol") {
        var wp = g.waypoints[g.wp];
        tx = wp[0]; ty = wp[1];
        if (g.pause > 0) { g.pause -= dt; }
        else if (dist(g.x, g.y, tx, ty) < 8) {
          g.wp = (g.wp + 1) % g.waypoints.length;
          g.pause = g.pauseTime;
        }
      } else if (g.state === "investigate") {
        tx = g.investigateX; ty = g.investigateY;
        if (dist(g.x, g.y, tx, ty) < 12) {
          g.pause += dt;
          if (g.pause > 2.5) { g.state = "patrol"; g.pause = 0; }
        } else g.pause = 0;
      } else if (g.state === "chase") {
        tx = g.lastSeenX; ty = g.lastSeenY; speed = C.CHASE_SPEED * w.diff.guardSpeed;
        g.chaseT -= dt;
        if (g.chaseT <= 0) { g.state = "patrol"; }
        if (dist(g.x, g.y, p.x, p.y) < C.GUARD_R + C.PLAYER_R + 2) {
          if (w.alarm >= C.CHASE_ALARM) { w.caught = true; return; }
          // bumped into a calm guard: he gets suspicious, shoves you back
          w.alarm = Math.min(100, w.alarm + 25);
          window.HALCYON_AUDIO.sfx.spotted();
          toast(w, "Guard bumped into you! +25 alarm!");
          var dx = p.x - g.x, dy = p.y - g.y, d = Math.max(1, Math.sqrt(dx * dx + dy * dy));
          moveCircle(w, p, dx / d * 46, dy / d * 46, C.PLAYER_R);
          g.state = "investigate"; g.investigateX = p.x; g.investigateY = p.y; g.pause = 0;
        }
      }
      if (g.state !== "patrol" || g.pause <= 0) {
        var dx = tx - g.x, dy = ty - g.y, d = Math.sqrt(dx * dx + dy * dy);
        if (d > 2) {
          g.dir = Math.atan2(dy, dx);
          var step = Math.min(speed * dt, d);
          moveCircle(w, g, dx / d * step, dy / d * step, C.GUARD_R);
        }
      }
    }
  }

  function updateDetection(w, dt) {
    var p = w.player;
    var seen = false, seenByGuard = null;
    var hidden = inSmoke(w, p.x, p.y);
    if (!hidden) {
      for (var i = 0; i < w.guards.length; i++) {
        var g = w.guards[i];
        if (inCone(g.x, g.y, g.dir, C.CONE_RANGE, C.CONE_HALF, p.x, p.y) &&
            !losBlocked(w, g.x, g.y, p.x, p.y)) {
          seen = true; seenByGuard = g; break;
        }
      }
      if (!seen) {
        for (var j = 0; j < w.cameras.length; j++) {
          var cam = w.cameras[j];
          if (w.elapsed < cam.disabledUntil) continue;
          var cdir = cam.base + Math.sin(cam.t * cam.speed) * cam.sweep;
          if (inCone(cam.x, cam.y, cdir, C.CAM_RANGE, C.CAM_HALF, p.x, p.y) &&
              !losBlocked(w, cam.x, cam.y, p.x, p.y)) { seen = true; break; }
        }
      }
    }
    if (seen) {
      var wasSpotted = w.spotted;
      w.spotted = true;
      w.alarm = Math.min(100, w.alarm + C.ALARM_SEEN_RATE * w.crew.detect * dt);
      if (!wasSpotted) { window.HALCYON_AUDIO.sfx.spotted(); toast(w, "SPOTTED! Break line of sight!"); }
      if (seenByGuard) {
        seenByGuard.lastSeenX = p.x; seenByGuard.lastSeenY = p.y;
        if (w.alarm >= C.CHASE_ALARM) { seenByGuard.state = "chase"; seenByGuard.chaseT = 4; }
        else if (seenByGuard.state === "patrol") { seenByGuard.state = "investigate"; seenByGuard.investigateX = p.x; seenByGuard.investigateY = p.y; seenByGuard.pause = 0; }
      }
    } else {
      w.spotted = false;
      w.alarm = Math.max(0, w.alarm - C.ALARM_DECAY * dt);
    }
    if (w.alarm >= 100 && !w.lockdown) {
      w.lockdown = true;
      window.HALCYON_AUDIO.sfx.alarm();
      toast(w, "LOCKDOWN! Every guard is hunting you!", 3);
      for (var k = 0; k < w.guards.length; k++) {
        w.guards[k].state = "chase"; w.guards[k].lastSeenX = p.x; w.guards[k].lastSeenY = p.y; w.guards[k].chaseT = 6;
      }
    }
    if (w.alarm < 100) w.lockdown = false;
    if (w.alarm > w.peakAlarm) w.peakAlarm = w.alarm;
  }

  function nearestInteractable(w) {
    var p = w.player, L = w.level;
    var best = null, bd = 52;
    function consider(kind, x, y, label, need) {
      var d = dist(p.x, p.y, x, y);
      if (d < bd && (!need || need())) { bd = d; best = { kind: kind, x: x, y: y, label: label }; }
    }
    consider("vault", L.vault.x, L.vault.y + 40, "Crack the vault [E]", function () { return !w.vaultOpen; });
    consider("diamond", L.vault.x, L.vault.y, "Grab the Halcyon Diamond [E]", function () { return w.vaultOpen && !w.diamond; });
    consider("terminal", L.terminal.x, L.terminal.y, "Disable cameras [hold E]", function () { return !w.terminalUsed; });
    consider("safe", L.safe.x, L.safe.y, "Crack the safe [hold E]", function () { return !w.safeCracked; });
    for (var i = 0; i < w.loot.length; i++) {
      var l = w.loot[i];
      if (!l.taken) consider("loot:" + l.id, l.x, l.y, "Grab " + l.label + " [E]");
    }
    return best;
  }

  function doInteract(w, it) {
    var p = w.player;
    if (it.kind === "vault") { window.HALCYON_AUDIO.sfx.click(); return "vault"; }
    if (it.kind === "diamond") {
      w.diamond = true; w.lootValue += 12000; w.lootCount++;
      window.HALCYON_AUDIO.sfx.pickup();
      toast(w, "THE HALCYON DIAMOND IS YOURS! Get to the van!", 3);
      return "done";
    }
    if (it.kind.indexOf("loot:") === 0) {
      var id = it.kind.slice(5);
      for (var i = 0; i < w.loot.length; i++) {
        if (w.loot[i].id === id && !w.loot[i].taken) {
          w.loot[i].taken = true; w.lootValue += w.loot[i].value; w.lootCount++;
          window.HALCYON_AUDIO.sfx.pickup();
          toast(w, "+" + w.loot[i].value.toLocaleString("en-US") + " — " + w.loot[i].label);
        }
      }
      return "done";
    }
    return "done";
  }

  function updateInteract(w, dt, eHeld) {
    var it = nearestInteractable(w);
    w.interact = it;
    if (!it) { w.interactProgress = 0; w.interactKind = null; return null; }
    if (it.kind === "terminal" || it.kind === "safe") {
      if (eHeld) {
        w.interactKind = it.kind;
        w.interactProgress += dt / (it.kind === "terminal" ? 2.0 : 2.5);
        if (w.interactProgress >= 1) {
          w.interactProgress = 0;
          if (it.kind === "terminal") {
            w.terminalUsed = true;
            for (var i = 0; i < w.cameras.length; i++) w.cameras[i].disabledUntil = w.elapsed + 25;
            window.HALCYON_AUDIO.sfx.safe();
            toast(w, "Cameras disabled for 25 seconds!", 3);
          } else {
            w.safeCracked = true; w.lootValue += 4000; w.lootCount++;
            window.HALCYON_AUDIO.sfx.safe();
            toast(w, "+4,000 — Manager safe cracked!", 3);
          }
        }
      } else w.interactProgress = 0;
      return null;
    }
    if (eHeld && it.kind === "vault") return "vault";
    if (eHeld) return doInteract(w, it);
    return null;
  }

  function updatePlayer(w, dt, input) {
    var p = w.player;
    var ax = input.axis();
    p.sneaking = !!input.pressed("shift");
    var speed = (p.sneaking ? C.SNEAK_SPEED : C.WALK_SPEED) * w.crew.speed;
    p.moving = false;
    if (ax.x || ax.y) {
      p.dir = Math.atan2(ax.y, ax.x);
      moveCircle(w, p, ax.x * speed * dt, ax.y * speed * dt, C.PLAYER_R);
      p.moving = true; p.clickX = null; p.clickY = null;
    } else if (p.clickX !== null) {
      var dx = p.clickX - p.x, dy = p.clickY - p.y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < 6) { p.clickX = null; p.clickY = null; }
      else {
        p.dir = Math.atan2(dy, dx);
        var step = Math.min(speed * dt, d);
        var ox = p.x, oy = p.y;
        moveCircle(w, p, dx / d * step, dy / d * step, C.PLAYER_R);
        if (Math.abs(p.x - ox) < 0.01 && Math.abs(p.y - oy) < 0.01) { p.clickX = null; p.clickY = null; }
        p.moving = true;
      }
    }
    // exit check
    var ez = w.level.exitZone;
    if (w.diamond && p.x > ez.x && p.x < ez.x + ez.w && p.y > ez.y - 6) {
      w.won = true;
      w.timeBonus = Math.round(w.timeLeft) * 10;
      w.score = w.lootValue + w.timeBonus - Math.round(w.peakAlarm) * 20;
      w.rank = w.score >= 20000 ? "S" : w.score >= 15000 ? "A" : w.score >= 10000 ? "B" : "C";
      window.HALCYON_AUDIO.sfx.win();
    }
  }

  function update(w, dt, input) {
    if (w.won || w.caught) return;
    w.elapsed += dt;
    w.timeLeft -= dt;
    if (w.timeLeft <= 0) { w.timeLeft = 0; w.caught = true; w.events.push("timeout"); return; }
    for (var i = 0; i < w.cameras.length; i++) w.cameras[i].t += dt;
    for (var s = w.smokeClouds.length - 1; s >= 0; s--) {
      w.smokeClouds[s].t -= dt;
      if (w.smokeClouds[s].t <= 0) w.smokeClouds.splice(s, 1);
    }
    for (var t = w.toasts.length - 1; t >= 0; t--) {
      w.toasts[t].t -= dt;
      if (w.toasts[t].t <= 0) w.toasts.splice(t, 1);
    }
    updatePlayer(w, dt, input);
    if (w.won) return;
    updateGuards(w, dt);
    if (w.caught) return;
    updateDetection(w, dt);
  }

  window.HALCYON_WORLD = {
    createWorld: createWorld, update: update, updateInteract: updateInteract,
    throwCoin: throwCoin, useSmoke: useSmoke, useEmp: useEmp, toast: toast,
    nearestGuard: nearestGuard, inSmoke: inSmoke, losBlocked: losBlocked,
    inCone: inCone, dist: dist
  };
})();
