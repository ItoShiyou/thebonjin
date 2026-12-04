(function () {
  "use strict";
  var calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!calm) document.documentElement.classList.add("js");

  var dog = document.querySelector(".dog-btn");
  var svg = document.querySelector(".dog");
  var lookBack;

  /* 犬の顔を、指やマウスのほうへ向ける（上なら見上げ、下なら見下ろす） */
  function lookAt(x, y, hold) {
    if (!svg || calm) return;
    var b = svg.getBoundingClientRect();
    var hx = b.left + b.width * 0.55, hy = b.top + b.height * 0.25;
    var dy = y - hy, dx = Math.abs(x - hx) + b.width * 0.3;
    var deg = Math.max(-14, Math.min(12, Math.atan2(dy, dx) * 180 / Math.PI * 0.45));
    svg.style.setProperty("--look", deg.toFixed(1) + "deg");
    clearTimeout(lookBack);
    if (hold) lookBack = setTimeout(function () { svg.style.setProperty("--look", "0deg"); }, hold);
  }
  var ticking = false, px = 0, py = 0;
  window.addEventListener("pointermove", function (e) {
    if (e.pointerType !== "mouse") return;
    px = e.clientX; py = e.clientY;
    if (!ticking) { ticking = true; requestAnimationFrame(function () { ticking = false; lookAt(px, py, 2500); }); }
  }, { passive: true });

  /* 犬をなでる：見上げて、跳ねて、耳としっぽが動く */
  var busy = false;
  function pet() {
    if (!dog || busy) return;
    dog.classList.remove("pet");
    void dog.offsetWidth;
    dog.classList.add("pet");
    if (svg) svg.style.setProperty("--look", "-12deg");
    clearTimeout(lookBack);
    lookBack = setTimeout(function () { svg.style.setProperty("--look", "0deg"); }, 900);
    setTimeout(function () { dog.classList.remove("pet"); }, 950);
  }
  if (dog) {
    dog.addEventListener("click", pet);
    /* マウスや指で、犬の上をなでるように動かしても喜ぶ */
    var stroke = 0, lastP = null, petAt = 0;
    dog.addEventListener("pointermove", function (e) {
      if (e.pointerType !== "mouse" && !e.buttons) return;
      if (lastP) stroke += Math.abs(e.clientX - lastP.x) + Math.abs(e.clientY - lastP.y);
      lastP = { x: e.clientX, y: e.clientY };
      if (stroke > 140 && Date.now() - petAt > 1200) { stroke = 0; petAt = Date.now(); pet(); }
    });
    dog.addEventListener("pointerleave", function () { stroke = 0; lastP = null; });
  }

  /* ボール遊び：表面でボールをつかんでスワイプすると投げられる。
     犬が目で追い、足あとを残しながら取りに行き、くわえて戻ってくる */
  var front = document.getElementById("front");
  var hint = document.querySelector(".hint");
  function rel(el) {
    var f = front.getBoundingClientRect(), b = el.getBoundingClientRect();
    return { x: b.left - f.left, y: b.top - f.top, w: b.width, h: b.height };
  }
  function stampAt(x, y, deg) {
    var s = document.createElement("span");
    s.className = "stamp";
    s.style.left = x + "px";
    s.style.top = y + "px";
    s.style.setProperty("--r", deg + "deg");
    s.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><use href="#paw"/></svg>';
    front.appendChild(s);
    setTimeout(function () { s.remove(); }, 1900);
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
  function moveDog(dx, ms) {
    var dir = dx < (parseFloat(dog.dataset.dx) || 0) ? -1 : 1;
    dog.classList.toggle("left", dir < 0);
    dog.classList.add("run");
    var from = parseFloat(dog.dataset.dx) || 0;
    var start = performance.now(), side = 1, lastStamp = 0;
    return new Promise(function (ok) {
      (function frame(now) {
        var t = Math.min(1, (now - start) / ms);
        var e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        var x = from + (dx - from) * e;
        dog.style.transform = "translateX(" + x.toFixed(1) + "px)";
        if (now - lastStamp > 130 && t < 0.97) {
          lastStamp = now;
          var d = rel(dog);
          side = -side;
          stampAt(d.x + d.w * (dir > 0 ? 0.42 : 0.58), d.y + d.h - 4 + side * 4, dir > 0 ? 90 : -90);
        }
        if (t < 1) requestAnimationFrame(frame);
        else { dog.dataset.dx = dx; dog.classList.remove("run"); ok(); }
      })(start);
    });
  }
  /* 止まったボールを、犬が取りに行って戻ってくる */
  function fetchBall(ball, x) {
    var home = rel(dog);
    home.x -= parseFloat(dog.dataset.dx) || 0;
    var mouth = home.w * 0.68;
    var toRight = x > home.x + home.w / 2;
    var dx = toRight ? x - (home.x + mouth) : x - (home.x + home.w - mouth);
    if (Math.abs(dx) < 10) dx = 0;
    var ms = Math.max(350, Math.min(1400, Math.abs(dx) * 2.2));
    return wait(250)
      .then(function () { return dx ? moveDog(dx, ms) : null; })
      .then(function () {
        ball.classList.add("caught");
        svg.style.setProperty("--look", "10deg");
        return wait(260);
      })
      .then(function () {
        ball.remove();
        dog.classList.add("happy");
        svg.style.setProperty("--look", "-8deg");
        return wait(700);
      })
      .then(function () {
        dog.classList.remove("happy");
        svg.style.setProperty("--look", "0deg");
        return dx ? moveDog(0, ms) : null;
      })
      .then(function () {
        dog.classList.remove("left");
        dog.style.transform = "";
        dog.classList.remove("sit");
        void dog.offsetWidth;
        dog.classList.add("sit");
        busy = false;
      });
  }

  /* ボールを放ったあとの動き：重力で弧を描き、地面と端で弾み、転がって止まる */
  function fly(ball, x, y, vx, vy, spin) {
    var f = front.getBoundingClientRect();
    var home = rel(dog);
    var ground = home.y + home.h - 9;
    var W = f.width, G = 2600, last = performance.now(), born = last, rot = 0, H = 1 / 120;
    function sub(dt) {
      var onGround = y >= ground - 0.5 && Math.abs(vy) < 1;
      if (!onGround) vy += G * dt;
      x += vx * dt; y += vy * dt;
      if (y >= ground) {
        y = ground;
        if (vy > 0) { vy = vy > 160 ? -vy * 0.48 : 0; vx *= 0.8; }
      }
      if (y < 10) { y = 10; vy = Math.abs(vy) * 0.4; }
      if (x < 10) { x = 10; vx = Math.abs(vx) * 0.6; }
      if (x > W - 10) { x = W - 10; vx = -Math.abs(vx) * 0.6; }
      if (y >= ground && vy === 0) vx *= Math.pow(0.04, dt);
      rot += vx * dt * 2.2 + spin * dt;
      spin *= Math.pow(0.3, dt);
    }
    (function step(now) {
      /* 実際に過ぎた時間ぶん、細かく刻んで進める（画面の描きかえが遅い端末でも同じ速さ） */
      var el = Math.min(0.25, (now - last) / 1000);
      last = now;
      while (el > 0) { var d = Math.min(H, el); sub(d); el -= d; }
      ball.style.left = x.toFixed(1) + "px";
      ball.style.top = y.toFixed(1) + "px";
      ball.style.transform = "rotate(" + rot.toFixed(0) + "deg)";
      lookAt(f.left + x, f.top + y, 1500);
      var still = y >= ground && vy === 0 && Math.abs(vx) < 22;
      if (!still && now - born < 7000) requestAnimationFrame(step);
      else fetchBall(ball, x);
    })(last);
  }

  /* つかんで、スワイプして、離すと投げられる。動かさずに離すと、ぽんと軽く上に放る */
  var grab = null;
  if (front && dog && !calm) {
    front.addEventListener("pointerdown", function (e) {
      if (busy || e.target.closest("a,button")) return;
      busy = true;
      if (hint) hint.classList.add("gone");
      var f = front.getBoundingClientRect();
      var ball = document.createElement("span");
      ball.className = "ball held";
      var x = e.clientX - f.left, y = e.clientY - f.top;
      ball.style.left = x + "px";
      ball.style.top = y + "px";
      front.appendChild(ball);
      grab = { ball: ball, id: e.pointerId, pts: [{ x: x, y: y, t: performance.now() }], moved: 0 };
      try { front.setPointerCapture(e.pointerId); } catch (err) {}
      lookAt(e.clientX, e.clientY, 1500);
    });
    front.addEventListener("pointermove", function (e) {
      if (!grab || e.pointerId !== grab.id) return;
      var f = front.getBoundingClientRect();
      var x = Math.max(10, Math.min(f.width - 10, e.clientX - f.left)), y = Math.max(10, e.clientY - f.top);
      var p = grab.pts[grab.pts.length - 1];
      grab.moved += Math.abs(x - p.x) + Math.abs(y - p.y);
      grab.pts.push({ x: x, y: y, t: performance.now() });
      if (grab.pts.length > 8) grab.pts.shift();
      grab.ball.style.left = x + "px";
      grab.ball.style.top = y + "px";
      lookAt(e.clientX, e.clientY, 1500);
    });
    var letGo = function (e) {
      if (!grab || e.pointerId !== grab.id) return;
      var g = grab; grab = null;
      g.ball.classList.remove("held");
      var a = g.pts[g.pts.length - 1], now = performance.now(), b = a;
      for (var k = g.pts.length - 1; k >= 0; k--) { b = g.pts[k]; if (now - b.t > 90) break; }
      var dt = Math.max(16, a.t - b.t) / 1000;
      var vx = (a.x - b.x) / dt, vy = (a.y - b.y) / dt;
      if (now - a.t > 120) { vx *= 0.2; vy *= 0.2; }
      var sp = Math.sqrt(vx * vx + vy * vy), max = 3200;
      if (sp > max) { vx *= max / sp; vy *= max / sp; }
      if (g.moved < 6) { vx = 0; vy = -520; }
      fly(g.ball, a.x, a.y, vx, vy, vx * 0.6);
    };
    front.addEventListener("pointerup", letGo);
    front.addEventListener("pointercancel", letGo);
  }

  /* ================= 裏面 =================
     左：奥へ続く通路（名刺の裏のグリッド）。いちばん奥に GitHub への入口（名刺ではQRの場所）
     右：Welcome! と、通路のほうを向く犬 */
  var card = document.getElementById("card");
  var tunnel = document.getElementById("tunnel");
  var cv = tunnel && tunnel.querySelector(".tunnel-cv");
  var portal = document.getElementById("portal");
  var dog2 = document.querySelector(".dog2");
  var far = { x: 0, y: 0, w: 0, h: 0 }, flowT = 0, lastNow = 0, vx = 0, vy = 0, pulses = [];

  /* 通路を描く：外枠（面の四辺）から、奥の小さな四角へ向かう壁・床・天井のグリッド。横の枠はゆっくり手前へ流れる */
  function drawTunnel(now) {
    if (!cv) return;
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    var g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, h);
    var px = parseFloat(card.style.getPropertyValue("--px")) || 0;
    var py = parseFloat(card.style.getPropertyValue("--py")) || 0;
    vx += (px - vx) * 0.1; vy += (py - vy) * 0.1;
    /* 奥の四角：名刺と同じく、左下寄り */
    var fs = Math.min(w, h) * 0.2;
    var fx = w * 0.17 - vx * w * 0.05, fy = h * 0.8 - vy * h * 0.04;
    far = { x: fx, y: fy, w: fs, h: fs };
    var L = fx - fs / 2, R = fx + fs / 2, T = fy - fs / 2, B = fy + fs / 2;
    if (!calm && now) flowT = (flowT + (now - lastNow) / 1000 * 0.16) % 1;
    lastNow = now || 0;
    function lerp(a, b, t) { return a + (b - a) * t; }
    /* 奥行き（0＝手前の外枠、1＝奥の四角）を遠近法で割り付ける */
    function ring(t) { return { l: lerp(0, L, t), r: lerp(w, R, t), t: lerp(0, T, t), b: lerp(h, B, t) }; }
    g.lineWidth = 1;
    /* 奥へ流れる枠 */
    for (var k = 0; k < 16; k++) {
      var z = k + flowT;
      var t = 1 - 1 / (1 + z * 0.55);
      var rg = ring(t);
      var a = 0.30 * Math.min(1, (1 - t) * 3) * Math.min(1, t * 6 + 0.15);
      g.strokeStyle = "rgba(170,188,220," + a.toFixed(3) + ")";
      g.strokeRect(rg.l + 0.5, rg.t + 0.5, rg.r - rg.l, rg.b - rg.t);
    }
    /* 奥の四角へ向かう線（壁・床・天井の縦の目地） */
    var n = 9;
    g.strokeStyle = "rgba(170,188,220,.30)";
    g.beginPath();
    for (var m = 0; m <= n; m++) {
      var u = m / n;
      g.moveTo(lerp(0, w, u), 0); g.lineTo(lerp(L, R, u), T);
      g.moveTo(lerp(0, w, u), h); g.lineTo(lerp(L, R, u), B);
      g.moveTo(0, lerp(0, h, u)); g.lineTo(L, lerp(T, B, u));
      g.moveTo(w, lerp(0, h, u)); g.lineTo(R, lerp(T, B, u));
    }
    g.stroke();
    /* ボールが届いた合図：奥の四角から広がる枠 */
    var tn = performance.now();
    pulses = pulses.filter(function (p) { return tn - p < 1200; });
    pulses.forEach(function (p) {
      var age = (tn - p) / 1200, grow = fs * (0.6 + age * 1.6);
      g.strokeStyle = "rgba(255,255,255," + (0.5 * (1 - age)).toFixed(3) + ")";
      g.strokeRect(fx - grow / 2, fy - grow / 2, grow, grow);
    });
    if (portal) {
      portal.style.left = fx.toFixed(1) + "px";
      portal.style.top = fy.toFixed(1) + "px";
      portal.style.width = portal.style.height = Math.round(fs * 0.86) + "px";
    }
  }
  var tunOn = false;
  function loop(now) { drawTunnel(now); if (tunOn) requestAnimationFrame(loop); }
  if (cv) {
    drawTunnel(0);
    window.addEventListener("resize", function () { drawTunnel(0); });
    if (!calm && "IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        var on = es[0].isIntersecting;
        if (on && !tunOn) { tunOn = true; lastNow = performance.now(); requestAnimationFrame(loop); }
        tunOn = on;
      }).observe(card);
    }
  }

  /* 通路をクリック（タップ）すると、白いボールが奥へ飛んでいく。犬はそれを見送る */
  if (tunnel && !calm) tunnel.addEventListener("click", function (e) {
    if (e.target.closest("a")) return;
    var b = tunnel.getBoundingClientRect();
    var x = e.clientX - b.left, y = e.clientY - b.top;
    var ball = document.createElement("span");
    ball.className = "toss";
    ball.style.left = x + "px";
    ball.style.top = y + "px";
    tunnel.appendChild(ball);
    var dx = far.x - x, dy = far.y - y;
    var anim = ball.animate([
      { transform: "translate(0,0) scale(1.15)", opacity: 1 },
      { transform: "translate(" + (dx * 0.45).toFixed(1) + "px," + (dy * 0.45 - 28).toFixed(1) + "px) scale(.55)", opacity: 1, offset: 0.45 },
      { transform: "translate(" + dx.toFixed(1) + "px," + dy.toFixed(1) + "px) scale(.12)", opacity: 0.2 }
    ], { duration: 1100, easing: "cubic-bezier(.3,.55,.45,1)" });
    if (dog2) {
      dog2.style.setProperty("--look2", "6deg");
      dog2.classList.remove("excited"); void dog2.offsetWidth; dog2.classList.add("excited");
    }
    anim.onfinish = function () {
      ball.remove();
      pulses.push(performance.now());
      if (portal) { portal.classList.remove("pulse"); void portal.offsetWidth; portal.classList.add("pulse"); }
      if (!tunOn) drawTunnel(0);
      setTimeout(function () { if (dog2) { dog2.style.setProperty("--look2", "0deg"); dog2.classList.remove("excited"); } }, 500);
    };
    if (tunnel.querySelectorAll(".toss").length > 6) tunnel.querySelector(".toss").remove();
  });

  /* 紺の面：マウスや指の位置で少しだけ傾き、通路の奥がずれて奥行きが出る */
  if (card && !calm) {
    var held = false, tiltT;
    var setTilt = function (nx, ny) {
      card.style.setProperty("--rx", (-ny * 4).toFixed(2) + "deg");
      card.style.setProperty("--ry", (nx * 5).toFixed(2) + "deg");
      card.style.setProperty("--px", nx.toFixed(3));
      card.style.setProperty("--py", ny.toFixed(3));
    };
    var fromEvent = function (e) {
      var b = card.getBoundingClientRect();
      var nx = Math.max(-1, Math.min(1, (e.clientX - b.left) / b.width * 2 - 1));
      var ny = Math.max(-1, Math.min(1, (e.clientY - b.top) / b.height * 2 - 1));
      card.classList.add("tilting");
      setTilt(nx, ny);
      if (dog2) dog2.style.setProperty("--look2", (ny * 8).toFixed(1) + "deg");
    };
    var onScroll = function () {
      if (held || card.classList.contains("tilting")) return;
      var b = card.getBoundingClientRect();
      var c = (b.top + b.height / 2) / window.innerHeight * 2 - 1;
      setTilt(0, Math.max(-1, Math.min(1, c)) * 0.6);
    };
    var release = function () {
      held = false;
      card.classList.remove("tilting");
      if (dog2) dog2.style.setProperty("--look2", "0deg");
      clearTimeout(tiltT);
      tiltT = setTimeout(onScroll, 50);
    };
    card.addEventListener("pointermove", function (e) { if (e.pointerType === "mouse" || held) fromEvent(e); });
    card.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" && !e.target.closest("a")) { held = true; fromEvent(e); } });
    card.addEventListener("pointerleave", release);
    card.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") release(); });
    card.addEventListener("pointercancel", release);
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  /* Welcome!：見えたら、ゲームの会話文のように一文字ずつ出す */
  var cat = document.getElementById("catch");
  var gh = document.querySelector(".gh");
  if (!cat || calm || !("IntersectionObserver" in window)) return;
  var label = (cat.innerText || cat.textContent).replace(/\s+/g, " ").trim();
  var chars = [];
  Array.prototype.slice.call(cat.childNodes).forEach(function (nd) {
    if (nd.nodeType !== 3) return;
    var frag = document.createDocumentFragment();
    nd.textContent.split("").forEach(function (c) {
      var sp = document.createElement("span");
      sp.className = "ch";
      sp.textContent = c;
      frag.appendChild(sp);
      chars.push(sp);
    });
    cat.replaceChild(frag, nd);
  });
  cat.setAttribute("aria-label", label);
  if (gh) gh.classList.add("wait");
  var io = new IntersectionObserver(function (es) {
    if (!es[0].isIntersecting) return;
    io.disconnect();
    cat.classList.add("typing");
    var i = 0;
    (function tick() {
      if (i < chars.length) {
        chars[i].classList.add("on");
        var c = chars[i].textContent;
        i++;
        setTimeout(tick, c === " " ? 60 : (c === "!" ? 260 : 110));
      } else {
        cat.classList.remove("typing");
        cat.classList.add("done");
        if (gh) gh.classList.remove("wait");
      }
    })();
  }, { threshold: 0.6 });
  io.observe(cat);
})();
