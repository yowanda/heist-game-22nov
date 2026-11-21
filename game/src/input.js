/* input.js — keyboard, mouse and touch input state for the heist.
   Exposes a single shared object; the game loop reads it each frame. */
(function () {
  "use strict";
  var keys = {};
  var mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
  var touch = { active: false, x: 0, y: 0 };

  function keyName(e) {
    var k = e.key ? e.key.toLowerCase() : "";
    if (k === " ") return "space";
    return k;
  }

  window.addEventListener("keydown", function (e) {
    var k = keyName(e);
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", "space"].indexOf(k) >= 0) e.preventDefault();
    if (!e.repeat) keys[k] = true;
    if (k === "m") window.HALCYON_AUDIO.toggleMute();
  });
  window.addEventListener("keyup", function (e) { keys[keyName(e)] = false; });
  window.addEventListener("blur", function () { for (var k in keys) keys[k] = false; });

  function canvasPos(e, canvas) {
    var r = canvas.getBoundingClientRect();
    return { x: (e.clientX - r.left) * (canvas.width / r.width), y: (e.clientY - r.top) * (canvas.height / r.height) };
  }

  function bind(canvas) {
    canvas.addEventListener("mousemove", function (e) {
      var p = canvasPos(e, canvas); mouse.x = p.x; mouse.y = p.y;
    });
    canvas.addEventListener("mousedown", function (e) {
      var p = canvasPos(e, canvas);
      mouse.x = p.x; mouse.y = p.y; mouse.down = true;
      mouse.clicked = true; mouse.clickX = p.x; mouse.clickY = p.y;
    });
    window.addEventListener("mouseup", function () { mouse.down = false; });
    canvas.addEventListener("touchstart", function (e) {
      e.preventDefault();
      var t = e.changedTouches[0], p = canvasPos(t, canvas);
      touch.active = true; touch.x = p.x; touch.y = p.y;
      mouse.x = p.x; mouse.y = p.y; mouse.clicked = true; mouse.clickX = p.x; mouse.clickY = p.y;
    }, { passive: false });
    canvas.addEventListener("touchmove", function (e) {
      e.preventDefault();
      var t = e.changedTouches[0], p = canvasPos(t, canvas);
      touch.x = p.x; touch.y = p.y; mouse.x = p.x; mouse.y = p.y;
    }, { passive: false });
    canvas.addEventListener("touchend", function (e) { e.preventDefault(); touch.active = false; }, { passive: false });
  }

  window.HALCYON_INPUT = {
    keys: keys, mouse: mouse, touch: touch, bind: bind,
    pressed: function (k) { return !!keys[k]; },
    consumeClick: function () {
      if (!mouse.clicked) return null;
      mouse.clicked = false;
      return { x: mouse.clickX, y: mouse.clickY };
    },
    axis: function () {
      var x = 0, y = 0;
      if (keys["a"] || keys["arrowleft"]) x -= 1;
      if (keys["d"] || keys["arrowright"]) x += 1;
      if (keys["w"] || keys["arrowup"]) y -= 1;
      if (keys["s"] || keys["arrowdown"]) y += 1;
      if (x && y) { x *= 0.7071; y *= 0.7071; }
      return { x: x, y: y };
    }
  };
})();
