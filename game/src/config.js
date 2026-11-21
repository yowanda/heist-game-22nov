/* config.js — constants and the Halcyon Reserve Bank floor layout.
   One fixed, hand-designed floor: lobby, vault chamber, security office
   and manager's office. All coordinates are in the 1280x720 play space. */
(function () {
  "use strict";
  var W = 1280, H = 720;

  var CREWS = {
    wren:  { id: "wren",  name: "WREN",  title: "The Swift",      desc: "+15% move speed. Outruns trouble.",        speed: 1.15, detect: 1.00, vaultZone: 1.00 },
    mole:  { id: "mole",  name: "MOLE",  title: "The Safecracker", desc: "Vault tumblers 40% wider. Cracks fast.",   speed: 1.00, detect: 1.00, vaultZone: 1.40 },
    ghost: { id: "ghost", name: "GHOST", title: "The Shadow",      desc: "Spotted 30% slower. Almost invisible.",    speed: 1.00, detect: 0.70, vaultZone: 1.00 }
  };

  var DIFFS = {
    rookie: { id: "rookie", name: "ROOKIE", time: 300, guards: 3, guardSpeed: 0.85, camSweep: 0.8, label: "3 guards · slow patrols · 5:00" },
    pro:    { id: "pro",    name: "PRO",    time: 240, guards: 4, guardSpeed: 1.00, camSweep: 1.0, label: "4 guards · 4:00 on the clock" },
    master: { id: "master", name: "MASTER", time: 180, guards: 5, guardSpeed: 1.15, camSweep: 1.25, label: "5 guards · fast patrols · 3:00" }
  };

  // Rects: {x, y, w, h}. Walls block movement and sight; cover blocks
  // movement and sight; desks block movement and sight (low cover).
  function buildLevel() {
    var walls = [
      // outer shell (door gaps left open at the bottom centre exit)
      { x: 0,    y: 0,   w: 1280, h: 24 },   // top
      { x: 0,    y: 0,   w: 24,   h: 720 },  // left
      { x: 1256, y: 0,   w: 24,   h: 720 },  // right
      { x: 0,    y: 696, w: 600,  h: 24 },   // bottom-left of exit
      { x: 680,  y: 696, w: 600,  h: 24 },   // bottom-right of exit
      // vault chamber (top centre): door gap x 600..680 at y 220
      { x: 480, y: 24,  w: 320, h: 16 },
      { x: 480, y: 24,  w: 16,  h: 196 },
      { x: 784, y: 24,  w: 16,  h: 196 },
      { x: 480, y: 204, w: 120, h: 16 },
      { x: 680, y: 204, w: 120, h: 16 },
      // security office (top left): door gap on right wall y 100..160
      { x: 24,  y: 204, w: 276, h: 16 },
      { x: 300, y: 24,  w: 16,  h: 76 },
      { x: 300, y: 160, w: 16,  h: 60 },
      // manager office (top right): door gap on left wall y 100..160
      { x: 980, y: 204, w: 276, h: 16 },
      { x: 964, y: 24,  w: 16,  h: 76 },
      { x: 964, y: 160, w: 16,  h: 60 }
    ];
    var cover = [
      // pillars
      { x: 408, y: 318, w: 28, h: 28 }, { x: 844, y: 318, w: 28, h: 28 },
      { x: 408, y: 508, w: 28, h: 28 }, { x: 844, y: 508, w: 28, h: 28 },
      // lobby desks (low cover, hide behind them)
      { x: 330, y: 420, w: 130, h: 46 }, { x: 820, y: 420, w: 130, h: 46 },
      { x: 560, y: 300, w: 160, h: 40 },
      // planters
      { x: 60,  y: 300, w: 40, h: 40 }, { x: 1180, y: 300, w: 40, h: 40 },
      { x: 60,  y: 620, w: 40, h: 40 }, { x: 1180, y: 620, w: 40, h: 40 },
      // display cases (loot sits on these)
      { x: 600, y: 360, w: 80, h: 30 },
      // vault plinth
      { x: 600, y: 60,  w: 80, h: 46 }
    ];
    var guards = [
      { id: 0, x: 300, y: 600, waypoints: [[300, 600], [640, 600], [980, 600], [640, 600]], pause: 1.2 },
      { id: 1, x: 300, y: 330, waypoints: [[300, 330], [980, 330]], pause: 1.6 },
      { id: 2, x: 480, y: 268, waypoints: [[480, 268], [800, 268]], pause: 1.0 },
      { id: 3, x: 1100, y: 300, waypoints: [[1100, 300], [1100, 620]], pause: 1.4 },
      { id: 4, x: 180, y: 300, waypoints: [[180, 300], [180, 620]], pause: 1.4 }
    ];
    var cameras = [
      { id: 0, x: 316, y: 30, base: Math.PI / 2, sweep: 0.9, speed: 0.55 },
      { id: 1, x: 964, y: 30, base: Math.PI / 2, sweep: 0.9, speed: 0.65 },
      { id: 2, x: 640, y: 216, base: Math.PI / 2, sweep: 1.1, speed: 0.5 }
    ];
    var loot = [
      { id: "cash1",  kind: "cash",  x: 395, y: 408, value: 2500, label: "Cash stack",    taken: false },
      { id: "gold1",  kind: "gold",  x: 885, y: 408, value: 5000, label: "Gold bars",     taken: false },
      { id: "jewel1", kind: "jewel", x: 640, y: 350, value: 8000, label: "Jewel case",    taken: false },
      { id: "cash2",  kind: "cash",  x: 120, y: 120, value: 2000, label: "Petty cash",    taken: false },
      { id: "gold2",  kind: "gold",  x: 1120, y: 150, value: 4500, label: "Gold reserve",  taken: false }
    ];
    return {
      walls: walls, cover: cover, guards: guards, cameras: cameras, loot: loot,
      playerSpawn: { x: 640, y: 660 },
      exitZone: { x: 600, y: 690, w: 80, h: 26 },
      vault: { x: 640, y: 84, doorX: 600, doorY: 40, doorW: 80, doorH: 66 },
      terminal: { x: 110, y: 90, label: "Camera terminal" },
      safe: { x: 1130, y: 90, label: "Manager safe" }
    };
  }

  window.HALCYON_CONFIG = {
    W: W, H: H, CREWS: CREWS, DIFFS: DIFFS, buildLevel: buildLevel,
    PLAYER_R: 13, GUARD_R: 14, WALK_SPEED: 132, SNEAK_SPEED: 72,
    GUARD_SPEED: 56, CHASE_SPEED: 108, CONE_RANGE: 175, CONE_HALF: 0.62,
    CAM_RANGE: 205, CAM_HALF: 0.5,
    ALARM_SEEN_RATE: 30, ALARM_DECAY: 6, CHASE_ALARM: 60,
    SMOKES: 2, COINS: 3, EMPS: 1
  };
})();
