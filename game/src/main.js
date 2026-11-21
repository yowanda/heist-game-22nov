/* main.js — game loop and screens for The Halcyon Heist.
   Phases: menu → play ⇄ vault → win | caught. Also honours ?shot=1..3,
   which stages a deterministic moment of the game for screenshots. */
(function () {
  "use strict";
  var C = window.HALCYON_CONFIG;
  var R = window.HALCYON_RENDER;
  var W = window.HALCYON_WORLD;
  var V = window.HALCYON_VAULT;
  var INPUT = window.HALCYON_INPUT;

  var canvas = document.getElementById("game");
  var ctx = canvas.getContext("2d");
  INPUT.bind(canvas);

  var phase = "menu";
  var sel = { crew: "wren", diff: "pro" };
  var world = null;
  var vault = V.createVault(1);
  var paused = false;
  var last = performance.now();
  var eHeld = false, ePressed = false;
  var coinArm = false;

  function params() {
    var q = {};
    var s = window.location.search.replace(/^\?/, "");
    s.split("&").forEach(function (kv) {
      var p = kv.split("=");
      if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || "");
    });
    return q;
  }

  function startGame() {
    world = W.createWorld(sel.crew, sel.diff);
    vault = V.createVault(world.crew.vaultZone);
    phase = "play";
    paused = false;
    window.HALCYON_AUDIO.unlock();
    window.HALCYON_AUDIO.sfx.click();
  }

  function stageShot(n) {
    startGame();
    var w = world;
    if (n === 1) {
      // Cover: mid-heist, thief sneaking between desks, cones sweeping.
      w.player.x = 520; w.player.y = 480; w.player.dir = -0.5; w.player.sneaking = true;
      w.alarm = 34; w.peakAlarm = 41;
      w.lootValue = 6500; w.lootCount = 2;
      w.loot[0].taken = true; w.loot[3].taken = true;
      w.timeLeft = 167;
      w.guards[0].x = 700; w.guards[0].y = 600; w.guards[0].dir = 0.3;
      w.guards[1].x = 760; w.guards[1].y = 330; w.guards[1].dir = Math.PI;
      w.guards[2].x = 560; w.guards[2].y = 268; w.guards[2].dir = 0;
      w.guards[3].x = 1100; w.guards[3].y = 470; w.guards[3].dir = -Math.PI / 2;
      w.cameras.forEach(function (c, i) { c.t = [0.4, 2.2, 1.1][i]; });
      W.toast(w, "SPOTTED! Break line of sight!", 99);
      w.spotted = false;
    } else if (n === 2) {
      // Vault minigame open, alarm climbing, guard closing in.
      w.player.x = 640; w.player.y = 150; w.player.dir = -Math.PI / 2;
      w.alarm = 52; w.peakAlarm = 52;
      w.lootValue = 9500; w.lootCount = 3;
      w.loot[0].taken = true; w.loot[1].taken = true; w.loot[3].taken = true;
      w.timeLeft = 118;
      w.guards[2].x = 700; w.guards[2].y = 268; w.guards[2].dir = Math.PI;
      w.guards[2].state = "investigate"; w.guards[2].investigateX = 640; w.guards[2].investigateY = 150;
      w.guards[1].x = 880; w.guards[1].y = 330; w.guards[1].dir = Math.PI;
      w.guards[0].x = 420; w.guards[0].y = 600; w.guards[0].dir = 0;
      phase = "vault";
      V.start(vault);
      vault.needle = 0.5; vault.locked[0] = true; vault.tumbler = 1;
    } else if (n === 3) {
      // Win screen: clean getaway with a full score breakdown.
      w.vaultOpen = true; w.diamond = true;
      w.lootValue = 31500; w.lootCount = 6;
      w.loot.forEach(function (l) { l.taken = true; });
      w.safeCracked = true; w.terminalUsed = true;
      w.timeLeft = 74; w.timeBonus = 740;
      w.peakAlarm = 58;
      w.score = 31500 + 740 - 58 * 20;
      w.rank = "S";
      w.won = true;
      phase = "win";
    }
  }

  function menuClick(p) {
    var ids = ["wren", "mole", "ghost"];
    ids.forEach(function (id, i) {
      var x = 290 + i * 230, y = 258;
      if (p.x >= x && p.x <= x + 200 && p.y >= y && p.y <= y + 110) { sel.crew = id; window.HALCYON_AUDIO.sfx.click(); }
    });
    var dIds = ["rookie", "pro", "master"];
    dIds.forEach(function (id, i) {
      var x = 290 + i * 230, y = 424;
      if (p.x >= x && p.x <= x + 200 && p.y >= y && p.y <= y + 64) { sel.diff = id; window.HALCYON_AUDIO.sfx.click(); }
    });
    if (p.x >= 490 && p.x <= 790 && p.y >= 520 && p.y <= 576) startGame();
  }

  function keyDown(k) {
    if (phase === "menu") {
      if (k === "1") sel.crew = "wren";
      if (k === "2") sel.crew = "mole";
      if (k === "3") sel.crew = "ghost";
      if (k === "4") sel.diff = "rookie";
      if (k === "5") sel.diff = "pro";
      if (k === "6") sel.diff = "master";
      if (k === "enter" || k === "space") startGame();
      return;
    }
    if (phase === "vault") {
      if (k === "space") {
        var res = V.press(vault);
        if (res === "bad") { world.alarm = Math.min(100, world.alarm + 15); W.toast(world, "Wrong tumbler! +15 alarm!", 2.5); }
        if (res === "done") {
          world.vaultOpen = true; world.vaultCracked = true;
          W.toast(world, "VAULT OPEN! Grab the diamond!", 3);
          phase = "play";
        }
      }
      if (k === "escape") phase = "play";
      return;
    }
    if (phase === "play") {
      if (k === "p") { paused = !paused; return; }
      if (k === "r") { startGame(); return; }
      if (k === "q") W.useSmoke(world);
      if (k === "f") W.useEmp(world);
      if (k === "c") {
        coinArm = true;
        W.toast(world, "Click where to toss the coin…");
      }
      if (k === "e") ePressed = true;
    }
    if ((phase === "win" || phase === "caught") && (k === "r" || k === "enter" || k === "space")) {
      phase = "menu";
    }
  }

  var prevKeys = {};
  function pollKeys() {
    var keys = INPUT.keys;
    ["1", "2", "3", "4", "5", "6", "enter", "space", "escape", "p", "r", "q", "f", "c", "e"].forEach(function (k) {
      if (keys[k] && !prevKeys[k]) keyDown(k);
      prevKeys[k] = !!keys[k];
    });
    eHeld = !!keys["e"];
  }

  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    pollKeys();
    var click = INPUT.consumeClick();

    if (phase === "menu" && click) menuClick(click);
    if ((phase === "win" || phase === "caught") && click) phase = "menu";

    if (phase === "play" && !paused && world) {
      if (click) {
        if (coinArm) {
          W.throwCoin(world, click.x, click.y);
          coinArm = false;
        } else if (click.y > 44) {
          world.player.clickX = click.x;
          world.player.clickY = click.y;
        }
      }
      if (ePressed) {
        var res = W.updateInteract(world, dt, true);
        if (res === "vault") {
          phase = "vault";
          V.start(vault);
        }
        ePressed = false;
      } else {
        W.updateInteract(world, dt, eHeld);
      }
      W.update(world, dt, INPUT);
      if (world.won) phase = "win";
      else if (world.caught) { phase = "caught"; window.HALCYON_AUDIO.sfx.caught(); }
    } else if (phase === "vault" && world) {
      V.update(vault, dt);
      world.elapsed += dt;
      world.timeLeft -= dt;
      if (world.timeLeft <= 0) { world.caught = true; world.events.push("timeout"); phase = "caught"; }
    } else if (phase === "play" && paused) {
      ePressed = false;
    }

    render();
    requestAnimationFrame(frame);
  }

  function render() {
    ctx.clearRect(0, 0, C.W, C.H);
    if (phase === "menu") { R.drawMenu(ctx, sel); return; }
    if (!world) return;
    R.drawFloor(ctx, world);
    R.drawLoot(ctx, world);
    R.drawCones(ctx, world);
    R.drawCameras(ctx, world);
    R.drawSmoke(ctx, world);
    world.guards.forEach(function (g) { R.drawGuard(ctx, g); });
    R.drawPlayer(ctx, world);
    R.drawHud(ctx, world, phase);
    if (phase === "vault") R.drawVaultOverlay(ctx, vault, world);
    if (phase === "win") R.drawEnd(ctx, world, true);
    if (phase === "caught") R.drawEnd(ctx, world, false);
    if (phase === "play" && paused) R.drawPaused(ctx);
  }

  // Test hooks (used by the maker's own playtest driver, not by the game).
  window.__heist = {
    phase: function () { return phase; },
    world: function () { return world; },
    start: startGame,
    setCrew: function (c) { sel.crew = c; },
    setDiff: function (d) { sel.diff = d; },
    teleport: function (x, y) { if (world) { world.player.x = x; world.player.y = y; world.player.clickX = null; } },
    setAlarm: function (n) { if (world) world.alarm = n; },
    openVault: function () { if (world) { world.vaultOpen = true; world.vaultCracked = true; } },
    giveDiamond: function () { if (world) { world.diamond = true; } },
    pressKey: keyDown,
    vault: function () { return vault; }
  };

  var q = params();
  if (q.shot) {
    var n = parseInt(q.shot, 10);
    if (n >= 1 && n <= 3) stageShot(n);
  }
  requestAnimationFrame(frame);
})();
