/* render.js — all canvas drawing for The Halcyon Heist: the bank floor,
   guards and their vision cones, cameras, loot, the thief, HUD, menus
   and the vault minigame overlay. */
(function () {
  "use strict";
  var C = window.HALCYON_CONFIG;

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCone(ctx, x, y, dir, range, half, color) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, range, dir - half, dir + half);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();
  }

  function drawFloor(ctx, w) {
    var L = w.level;
    ctx.fillStyle = "#101827";
    ctx.fillRect(0, 0, C.W, C.H);
    // marble tiles
    ctx.strokeStyle = "rgba(212,164,55,0.07)";
    ctx.lineWidth = 1;
    for (var x = 24; x < C.W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 24); ctx.lineTo(x, 696); ctx.stroke(); }
    for (var y = 24; y < C.H; y += 64) { ctx.beginPath(); ctx.moveTo(24, y); ctx.lineTo(1256, y); ctx.stroke(); }
    // red carpet runner down the middle
    ctx.fillStyle = "#5e1420";
    ctx.fillRect(596, 240, 88, 456);
    ctx.fillStyle = "#7a1a28";
    ctx.fillRect(600, 240, 80, 456);
    ctx.strokeStyle = "#d4a437";
    ctx.lineWidth = 2;
    ctx.strokeRect(600, 240, 80, 456);
    // vault chamber floor (dark steel + gold trim)
    ctx.fillStyle = "#1b2436";
    ctx.fillRect(496, 40, 288, 164);
    ctx.strokeStyle = "#d4a437";
    ctx.strokeRect(496, 40, 288, 164);
    // offices
    ctx.fillStyle = "#16202f";
    ctx.fillRect(24, 24, 276, 180);
    ctx.fillRect(980, 24, 276, 180);
    // walls
    ctx.fillStyle = "#2c3a52";
    L.walls.forEach(function (r) { ctx.fillRect(r.x, r.y, r.w, r.h); });
    ctx.fillStyle = "#d4a437";
    ctx.fillRect(0, 0, 1280, 4);
    // exit / getaway door
    ctx.fillStyle = "#0a0f18";
    ctx.fillRect(600, 696, 80, 24);
    ctx.fillStyle = "#f5c542";
    ctx.font = "bold 13px monospace";
    ctx.textAlign = "center";
    ctx.fillText("GETAWAY VAN ↓", 640, 714);
    // vault door
    ctx.fillStyle = "#3a4356";
    rr(ctx, L.vault.doorX, L.vault.doorY, L.vault.doorW, L.vault.doorH, 34);
    ctx.fill();
    ctx.strokeStyle = w.vaultOpen ? "#37d67a" : "#d4a437";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(640, 73, 22, 0, Math.PI * 2);
    ctx.fillStyle = "#232c3d";
    ctx.fill();
    ctx.strokeStyle = "#8a94a8";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(640, 73); ctx.lineTo(640 + 16 * Math.cos(w.elapsed * 0.4), 73 + 16 * Math.sin(w.elapsed * 0.4));
    ctx.strokeStyle = "#d4a437";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "bold 12px monospace";
    ctx.fillText(w.vaultOpen ? "OPEN" : "VAULT", 640, 122);
    // cover: desks, pillars, planters, cases
    L.cover.forEach(function (r) {
      ctx.fillStyle = "#31405c";
      rr(ctx, r.x, r.y, r.w, r.h, 6);
      ctx.fill();
      ctx.strokeStyle = "rgba(212,164,55,0.5)";
      ctx.lineWidth = 1.5;
      ctx.stroke();
    });
    // desk papers
    ctx.fillStyle = "#e8e2d0";
    ctx.fillRect(345, 432, 26, 18); ctx.fillRect(855, 432, 26, 18);
    ctx.fillRect(600, 312, 30, 16);
    // plants
    ctx.fillStyle = "#2f7a4a";
    ctx.beginPath(); ctx.arc(80, 320, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1200, 320, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(80, 640, 16, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(1200, 640, 16, 0, Math.PI * 2); ctx.fill();
    // terminal + safe labels
    ctx.fillStyle = "#37d67a";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "left";
    ctx.fillText("▣ CAMERA TERMINAL", 56, 82);
    ctx.fillStyle = "#f5c542";
    ctx.fillText("▣ MANAGER SAFE", 1060, 82);
  }

  function drawLoot(ctx, w) {
    w.loot.forEach(function (l) {
      if (l.taken) return;
      var pulse = 0.6 + 0.4 * Math.sin(w.elapsed * 3 + l.x);
      ctx.save();
      ctx.globalAlpha = 0.25 + 0.25 * pulse;
      ctx.fillStyle = "#f5c542";
      ctx.beginPath(); ctx.arc(l.x, l.y, 26, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = l.kind === "gold" ? "#f5c542" : l.kind === "jewel" ? "#7ee0ff" : "#7dd87d";
      if (l.kind === "gold") {
        ctx.fillRect(l.x - 12, l.y - 6, 24, 12);
        ctx.fillStyle = "#c9962e";
        ctx.fillRect(l.x - 12, l.y - 6, 24, 4);
      } else if (l.kind === "jewel") {
        ctx.beginPath();
        ctx.moveTo(l.x, l.y - 10); ctx.lineTo(l.x + 10, l.y); ctx.lineTo(l.x, l.y + 10); ctx.lineTo(l.x - 10, l.y);
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.beginPath(); ctx.arc(l.x - 3, l.y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillRect(l.x - 11, l.y - 7, 22, 14);
        ctx.fillStyle = "#4c9a52";
        ctx.fillRect(l.x - 11, l.y - 2, 22, 3);
      }
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.fillText("$" + l.value.toLocaleString("en-US"), l.x, l.y - 18);
    });
    if (w.vaultOpen && !w.diamond) {
      var p = 0.6 + 0.4 * Math.sin(w.elapsed * 4);
      ctx.save();
      ctx.globalAlpha = 0.3 + 0.3 * p;
      ctx.fillStyle = "#b678ff";
      ctx.beginPath(); ctx.arc(640, 84, 30, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "#d9a7ff";
      ctx.beginPath();
      ctx.moveTo(640, 70); ctx.lineTo(654, 84); ctx.lineTo(640, 98); ctx.lineTo(626, 84);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 12px monospace";
      ctx.textAlign = "center";
      ctx.fillText("HALCYON DIAMOND", 640, 52);
    }
  }

  function drawCones(ctx, w) {
    w.cameras.forEach(function (cam) {
      if (w.elapsed < cam.disabledUntil) return;
      var dir = cam.base + Math.sin(cam.t * cam.speed) * cam.sweep;
      drawCone(ctx, cam.x, cam.y, dir, C.CAM_RANGE, C.CAM_HALF, "rgba(255,190,60,0.13)");
    });
    w.guards.forEach(function (g) {
      var col = g.state === "chase" ? "rgba(255,60,60,0.20)" : g.state === "investigate" ? "rgba(255,160,40,0.17)" : "rgba(255,220,90,0.13)";
      drawCone(ctx, g.x, g.y, g.dir, C.CONE_RANGE, C.CONE_HALF, col);
    });
  }

  function drawCameras(ctx, w) {
    w.cameras.forEach(function (cam) {
      var off = w.elapsed < cam.disabledUntil;
      var dir = cam.base + Math.sin(cam.t * cam.speed) * cam.sweep;
      ctx.fillStyle = "#202a3a";
      ctx.beginPath(); ctx.arc(cam.x, cam.y, 10, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = off ? "#555" : "#ff5a5a";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cam.x, cam.y);
      ctx.lineTo(cam.x + 16 * Math.cos(dir), cam.y + 16 * Math.sin(dir));
      ctx.strokeStyle = off ? "#666" : "#ff5a5a";
      ctx.stroke();
      if (!off) {
        ctx.fillStyle = "#ff5a5a";
        ctx.beginPath(); ctx.arc(cam.x + 16 * Math.cos(dir), cam.y + 16 * Math.sin(dir), 3, 0, Math.PI * 2); ctx.fill();
      }
    });
  }

  function drawGuard(ctx, g) {
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath(); ctx.ellipse(g.x, g.y + 10, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#22355c";
    ctx.beginPath(); ctx.arc(g.x, g.y, C.GUARD_R, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#d4a437";
    ctx.beginPath(); ctx.arc(g.x, g.y - 4, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#f2c98a";
    ctx.beginPath(); ctx.arc(g.x + 5 * Math.cos(g.dir), g.y + 5 * Math.sin(g.dir) - 2, 4.5, 0, Math.PI * 2); ctx.fill();
    if (g.state === "chase") {
      ctx.fillStyle = "#ff4a4a";
      ctx.font = "bold 16px monospace"; ctx.textAlign = "center";
      ctx.fillText("!", g.x, g.y - 20);
    } else if (g.state === "investigate") {
      ctx.fillStyle = "#ffb02e";
      ctx.font = "bold 16px monospace"; ctx.textAlign = "center";
      ctx.fillText("?", g.x, g.y - 20);
    }
  }

  function drawPlayer(ctx, w) {
    var p = w.player;
    ctx.fillStyle = "rgba(0,0,0,0.4)";
    ctx.beginPath(); ctx.ellipse(p.x, p.y + 10, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    // smoke cloud first (under player)
    ctx.save();
    ctx.globalAlpha = p.sneaking ? 0.75 : 1;
    ctx.fillStyle = "#1c1c22";
    ctx.beginPath(); ctx.arc(p.x, p.y, C.PLAYER_R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d4a437";
    ctx.lineWidth = 2;
    ctx.stroke();
    // hood + gold mask
    ctx.fillStyle = "#f5c542";
    ctx.beginPath(); ctx.arc(p.x + 5 * Math.cos(p.dir), p.y + 5 * Math.sin(p.dir), 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "bold 9px monospace"; ctx.textAlign = "center";
    ctx.fillText(w.crew.name, p.x, p.y - 18);
    ctx.restore();
    if (w.diamond) {
      ctx.fillStyle = "#d9a7ff";
      ctx.beginPath();
      ctx.moveTo(p.x + 12, p.y - 12); ctx.lineTo(p.x + 18, p.y - 6); ctx.lineTo(p.x + 12, p.y); ctx.lineTo(p.x + 6, p.y - 6);
      ctx.closePath(); ctx.fill();
    }
  }

  function drawSmoke(ctx, w) {
    w.smokeClouds.forEach(function (s) {
      ctx.fillStyle = "rgba(200,200,210,0.28)";
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(200,200,210,0.18)";
      ctx.beginPath(); ctx.arc(s.x - 30, s.y + 14, s.r * 0.6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(s.x + 28, s.y - 12, s.r * 0.55, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawHud(ctx, w, phase) {
    ctx.fillStyle = "rgba(8,12,20,0.92)";
    ctx.fillRect(0, 0, C.W, 40);
    ctx.strokeStyle = "#d4a437";
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, 40); ctx.lineTo(C.W, 40); ctx.stroke();
    // alarm meter
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "bold 13px monospace"; ctx.textAlign = "left";
    ctx.fillText("ALARM", 16, 26);
    var ax = 80, aw = 220;
    ctx.fillStyle = "#222c3d";
    rr(ctx, ax, 14, aw, 16, 8); ctx.fill();
    var frac = w.alarm / 100;
    var col = frac < 0.4 ? "#37d67a" : frac < 0.7 ? "#ffb02e" : "#ff4a4a";
    if (frac > 0) {
      ctx.fillStyle = col;
      rr(ctx, ax, 14, Math.max(16, aw * frac), 16, 8); ctx.fill();
    }
    ctx.fillStyle = "#e8ecf4";
    ctx.fillText(Math.round(w.alarm) + "%", ax + aw + 10, 26);
    if (w.lockdown) {
      ctx.fillStyle = w.elapsed % 0.6 < 0.3 ? "#ff4a4a" : "#ffffff";
      ctx.font = "bold 14px monospace";
      ctx.fillText("!! LOCKDOWN !!", ax + aw + 60, 26);
    }
    // timer
    var t = Math.max(0, Math.ceil(w.timeLeft));
    var mm = Math.floor(t / 60), ss = ("0" + (t % 60)).slice(-2);
    ctx.fillStyle = t < 30 ? "#ff4a4a" : "#e8ecf4";
    ctx.font = "bold 18px monospace"; ctx.textAlign = "center";
    ctx.fillText(mm + ":" + ss, 640, 27);
    ctx.fillStyle = "#8a94a8";
    ctx.font = "11px monospace";
    ctx.fillText("until police arrive", 640, 38);
    // loot + tools
    ctx.textAlign = "right";
    ctx.fillStyle = "#f5c542";
    ctx.font = "bold 16px monospace";
    ctx.fillText("LOOT $" + w.lootValue.toLocaleString("en-US"), 1264, 20);
    ctx.fillStyle = "#8a94a8";
    ctx.font = "12px monospace";
    ctx.fillText("Smoke(Q) " + w.smokes + " · Coin(C) " + w.coins + " · EMP(F) " + w.emps +
      (w.diamond ? " · ◆ DIAMOND" : "") + " · " + (window.HALCYON_AUDIO.isMuted() ? "MUTED (M)" : "M mute"), 1264, 36);
    // objective
    ctx.textAlign = "left";
    ctx.fillStyle = "#c9d2e0";
    ctx.font = "12px monospace";
    var obj = !w.vaultOpen ? "OBJECTIVE: reach the vault, press E to crack it" :
      !w.diamond ? "OBJECTIVE: grab the Halcyon Diamond from the vault" :
      "OBJECTIVE: ESCAPE through the getaway door at the bottom!";
    ctx.fillText(obj, 16, 58);
    // spotted warning
    if (w.spotted) {
      ctx.fillStyle = "#ff4a4a";
      ctx.font = "bold 20px monospace"; ctx.textAlign = "center";
      ctx.fillText("SPOTTED!", 640, 84);
    }
    // interact prompt
    if (w.interact && phase === "play") {
      ctx.fillStyle = "rgba(8,12,20,0.85)";
      var label = w.interact.label;
      ctx.font = "bold 14px monospace";
      var tw = ctx.measureText(label).width + 24;
      rr(ctx, 640 - tw / 2, 640, tw, 30, 8); ctx.fill();
      ctx.strokeStyle = "#d4a437"; ctx.stroke();
      ctx.fillStyle = "#f5c542"; ctx.textAlign = "center";
      ctx.fillText(label, 640, 660);
      if (w.interactProgress > 0) {
        ctx.fillStyle = "#222c3d";
        ctx.fillRect(640 - 60, 676, 120, 8);
        ctx.fillStyle = "#37d67a";
        ctx.fillRect(640 - 60, 676, 120 * w.interactProgress, 8);
      }
    }
    // toasts
    ctx.textAlign = "center";
    w.toasts.forEach(function (toast, i) {
      ctx.globalAlpha = Math.min(1, toast.t * 2);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 15px monospace";
      ctx.fillText(toast.text, 640, 108 + i * 22);
      ctx.globalAlpha = 1;
    });
    // controls hint
    ctx.fillStyle = "rgba(138,148,168,0.9)";
    ctx.font = "11px monospace";
    ctx.textAlign = "left";
    ctx.fillText("WASD/arrows move · SHIFT sneak · E interact · Q smoke · C coin · F EMP · P pause · R restart", 16, 706);
  }

  function drawMenu(ctx, sel) {
    ctx.fillStyle = "rgba(6,9,16,0.88)";
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#d4a437";
    ctx.font = "bold 54px monospace";
    ctx.fillText("THE HALCYON HEIST", 640, 110);
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "18px monospace";
    ctx.fillText("One night. One vault. One diamond. Don't get caught.", 640, 142);
    ctx.fillStyle = "#8a94a8";
    ctx.font = "14px monospace";
    ctx.fillText("Sneak past the guards, dodge the cameras, crack the vault, grab the loot —", 640, 172);
    ctx.fillText("then run for the getaway van before the police arrive.", 640, 192);
    // crew cards
    ctx.font = "bold 16px monospace";
    ctx.fillStyle = "#f5c542";
    ctx.fillText("PICK YOUR CREW  (keys 1-3 or click)", 640, 240);
    var ids = ["wren", "mole", "ghost"];
    ids.forEach(function (id, i) {
      var crew = C.CREWS[id];
      var x = 290 + i * 230, y = 258, wdt = 200, hgt = 110;
      var chosen = sel.crew === id;
      ctx.fillStyle = chosen ? "#2c3a52" : "#16202f";
      rr(ctx, x, y, wdt, hgt, 10); ctx.fill();
      ctx.strokeStyle = chosen ? "#f5c542" : "#3a4a66";
      ctx.lineWidth = chosen ? 3 : 1.5;
      ctx.stroke();
      ctx.fillStyle = "#f5c542";
      ctx.font = "bold 20px monospace";
      ctx.fillText(crew.name, x + wdt / 2, y + 32);
      ctx.fillStyle = "#e8ecf4";
      ctx.font = "13px monospace";
      ctx.fillText(crew.title, x + wdt / 2, y + 54);
      ctx.fillStyle = "#8a94a8";
      ctx.font = "11px monospace";
      wrapText(ctx, crew.desc, x + wdt / 2, y + 74, 180, 14);
    });
    // difficulty
    ctx.fillStyle = "#f5c542";
    ctx.font = "bold 16px monospace";
    ctx.fillText("DIFFICULTY  (keys 4-6 or click)", 640, 410);
    var dIds = ["rookie", "pro", "master"];
    dIds.forEach(function (id, i) {
      var d = C.DIFFS[id];
      var x = 290 + i * 230, y = 424, wdt = 200, hgt = 64;
      var chosen = sel.diff === id;
      ctx.fillStyle = chosen ? "#2c3a52" : "#16202f";
      rr(ctx, x, y, wdt, hgt, 10); ctx.fill();
      ctx.strokeStyle = chosen ? "#f5c542" : "#3a4a66";
      ctx.lineWidth = chosen ? 3 : 1.5;
      ctx.stroke();
      ctx.fillStyle = "#e8ecf4";
      ctx.font = "bold 16px monospace";
      ctx.fillText(d.name, x + wdt / 2, y + 26);
      ctx.fillStyle = "#8a94a8";
      ctx.font = "11px monospace";
      ctx.fillText(d.label, x + wdt / 2, y + 46);
    });
    // start button
    ctx.fillStyle = "#d4a437";
    rr(ctx, 490, 520, 300, 56, 10); ctx.fill();
    ctx.fillStyle = "#101827";
    ctx.font = "bold 22px monospace";
    ctx.fillText("▶  START THE HEIST", 640, 556);
    ctx.fillStyle = "#8a94a8";
    ctx.font = "12px monospace";
    ctx.fillText("WASD / arrows to move · SHIFT sneak · E interact · Q smoke · C coin (then click) · F EMP", 640, 612);
    ctx.fillText("Click anywhere to move too. Grab loot, crack the vault, escape with the diamond.", 640, 632);
    ctx.fillText("A guard's yellow cone is its eyesight — stay out of it. Red means it sees you.", 640, 652);
  }

  function wrapText(ctx, text, cx, y, maxW, lh) {
    var words = text.split(" "), line = "";
    var yy = y;
    for (var i = 0; i < words.length; i++) {
      var test = line ? line + " " + words[i] : words[i];
      if (ctx.measureText(test).width > maxW && line) { ctx.fillText(line, cx, yy); line = words[i]; yy += lh; }
      else line = test;
    }
    ctx.fillText(line, cx, yy);
  }

  function drawVaultOverlay(ctx, v, w) {
    ctx.fillStyle = "rgba(4,6,12,0.82)";
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center";
    ctx.fillStyle = "#d4a437";
    ctx.font = "bold 30px monospace";
    ctx.fillText("CRACKING THE VAULT", 640, 130);
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "15px monospace";
    ctx.fillText("Press SPACE when the needle is inside a green zone. Three tumblers. A miss trips +15 alarm.", 640, 160);
    // dial
    var cx = 640, cy = 380, R = 150;
    ctx.fillStyle = "#16202f";
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#d4a437"; ctx.lineWidth = 3; ctx.stroke();
    // zones
    v.zones.forEach(function (z, i) {
      var locked = v.locked[i];
      var a0 = Math.PI + (z - v.zoneHalf) * Math.PI;
      var a1 = Math.PI + (z + v.zoneHalf) * Math.PI;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, R - 8, a0, a1);
      ctx.closePath();
      ctx.fillStyle = locked ? "#37d67a" : "rgba(55,214,122,0.55)";
      ctx.fill();
      ctx.fillStyle = "#e8ecf4";
      ctx.font = "bold 14px monospace";
      var la = Math.PI + z * Math.PI;
      ctx.fillText("T" + (i + 1), cx + (R - 42) * Math.cos(la), cy + (R - 42) * Math.sin(la) + 5);
    });
    // needle
    var na = Math.PI + v.needle * Math.PI;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + (R - 14) * Math.cos(na), cy + (R - 14) * Math.sin(na));
    ctx.strokeStyle = v.flash > 0 ? (v.flashGood ? "#37d67a" : "#ff4a4a") : "#ffffff";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = "#e8ecf4";
    ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#101827";
    ctx.font = "bold 12px monospace";
    ctx.fillText("SPACE", cx, cy + 4);
    ctx.fillStyle = "#8a94a8";
    ctx.font = "13px monospace";
    ctx.fillText("Tumbler " + (v.tumbler + 1) + " of 3  ·  ESC to step away", 640, 580);
  }

  function drawEnd(ctx, w, won) {
    ctx.fillStyle = won ? "rgba(6,20,12,0.88)" : "rgba(24,6,8,0.88)";
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.textAlign = "center";
    if (won) {
      ctx.fillStyle = "#37d67a";
      ctx.font = "bold 52px monospace";
      ctx.fillText("CLEAN GETAWAY!", 640, 150);
      ctx.fillStyle = "#e8ecf4";
      ctx.font = "18px monospace";
      ctx.fillText("The Halcyon Diamond is yours. The van screeches into the night.", 640, 188);
    } else {
      ctx.fillStyle = "#ff4a4a";
      ctx.font = "bold 52px monospace";
      ctx.fillText("CAUGHT!", 640, 150);
      ctx.fillStyle = "#e8ecf4";
      ctx.font = "18px monospace";
      ctx.fillText(w.events.indexOf("timeout") >= 0 ?
        "The police arrived before you escaped. The vault keeps its secrets." :
        "A guard grabbed you under the lobby lights. The heist is over.", 640, 188);
    }
    ctx.fillStyle = "#d4a437";
    ctx.font = "bold 16px monospace";
    ctx.fillText("— SCORE —", 640, 250);
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "18px monospace";
    var rows = won ? [
      ["Loot grabbed", "$" + w.lootValue.toLocaleString("en-US")],
      ["Time bonus", "+" + w.timeBonus.toLocaleString("en-US")],
      ["Alarm penalty (peak " + Math.round(w.peakAlarm) + "%)", "−" + (Math.round(w.peakAlarm) * 20).toLocaleString("en-US")],
      ["TOTAL SCORE", w.score.toLocaleString("en-US")],
      ["RANK", w.rank]
    ] : [
      ["Loot grabbed", "$" + w.lootValue.toLocaleString("en-US")],
      ["Items taken", String(w.lootCount)],
      ["Peak alarm", Math.round(w.peakAlarm) + "%"],
      ["The diamond", w.diamond ? "stolen, but you were caught" : "still in the vault"]
    ];
    rows.forEach(function (r, i) {
      ctx.textAlign = "right";
      ctx.fillText(r[0], 600, 290 + i * 34);
      ctx.textAlign = "left";
      ctx.fillText(r[1], 680, 290 + i * 34);
    });
    ctx.fillStyle = "#f5c542";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("Press R or click to run it back", 640, 500);
    ctx.fillStyle = "#8a94a8";
    ctx.font = "13px monospace";
    ctx.fillText("Tip: smoke the vault corridor, coin the guard away, crack the safe on the way out.", 640, 530);
  }

  function drawPaused(ctx) {
    ctx.fillStyle = "rgba(4,6,12,0.7)";
    ctx.fillRect(0, 0, C.W, C.H);
    ctx.fillStyle = "#e8ecf4";
    ctx.font = "bold 40px monospace";
    ctx.textAlign = "center";
    ctx.fillText("PAUSED", 640, 340);
    ctx.font = "15px monospace";
    ctx.fillText("Press P to keep sneaking", 640, 372);
  }

  window.HALCYON_RENDER = {
    drawFloor: drawFloor, drawCones: drawCones, drawLoot: drawLoot,
    drawCameras: drawCameras, drawGuard: drawGuard, drawPlayer: drawPlayer,
    drawSmoke: drawSmoke, drawHud: drawHud, drawMenu: drawMenu,
    drawVaultOverlay: drawVaultOverlay, drawEnd: drawEnd, drawPaused: drawPaused
  };
})();
