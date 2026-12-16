/**
 * VISE VERSE27 — Smooth Glowing Liquid-Flame Aura Orb Tracker
 * - Desktop / Laptop (pointer: fine): Silky 60fps cursor tracking + under-glass sheen
 * - Android / iOS (pointer: coarse): On-demand touch rendering at 1x DPR that sleeps
 *   at 0% CPU/GPU when idle to prevent scrolling lag or screen flashing
 */
(function () {
  "use strict";

  const canvas = document.getElementById("flame-orb-canvas");
  const underlay = document.getElementById("flame-underlay");

  if (!canvas) return;
  const ctx = canvas.getContext("2d", { alpha: true });

  const MODES = [{ name: "Sovereign", scale: 1.0, alpha: 1.0 }];
  const modeIndex = 0;

  let dpr = 1;
  let width = window.innerWidth;
  let height = window.innerHeight;
  let isCoarsePointer =
    window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

  const prefersReducedMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let hasUserMoved = false;
  let pointerInside = !isCoarsePointer;
  let visibilityAlpha = isCoarsePointer ? 0 : 1;
  let dirtySpecular = false;
  let rafId = null;

  const lastClient = { x: width * 0.68, y: height * 0.42 };
  const target = { x: width * 0.68, y: height * 0.42 };
  const head = { x: target.x, y: target.y };
  const tail = { x: target.x, y: target.y };
  const underlayPos = { x: target.x, y: target.y };

  let hoverBoost = 0;
  let hoverTarget = 0;
  let speedEnergy = 0;

  const wisps = [];
  const ripples = [];
  let wispCooldown = 0;

  let glassCards = [];

  function refreshGlassCards() {
    glassCards = Array.from(document.querySelectorAll(".liquid-glass"));
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    isCoarsePointer =
      window.matchMedia && window.matchMedia("(pointer: coarse)").matches;

    const rawDpr = window.devicePixelRatio || 1;
    // Use 1x DPR on coarse/mobile touchscreens for crisp soft glow with 4x lower fill cost
    dpr = isCoarsePointer ? 1 : width >= 1920 ? Math.min(rawDpr, 1.5) : Math.min(rawDpr, 2);

    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function updateGlassSpecular(clientX, clientY) {
    if (isCoarsePointer || !glassCards.length) return;
    for (let i = 0; i < glassCards.length; i++) {
      const el = glassCards[i];
      const rect = el.getBoundingClientRect();
      if (rect.bottom < -100 || rect.top > height + 100) continue;
      el.style.setProperty("--mx", (clientX - rect.left).toFixed(1) + "px");
      el.style.setProperty("--my", (clientY - rect.top).toFixed(1) + "px");
    }
  }

  function onPointerMove(e) {
    if (e.pointerType === "touch") return;
    hasUserMoved = true;
    pointerInside = true;
    lastClient.x = e.clientX;
    lastClient.y = e.clientY;
    target.x = e.clientX;
    target.y = e.clientY;
    dirtySpecular = true;

    const interactive =
      e.target &&
      e.target.closest &&
      e.target.closest("[data-flame-boost], a, button");
    hoverTarget = interactive ? 1 : 0;
    startLoop();
  }

  function onScroll() {
    if (hasUserMoved && !isCoarsePointer) {
      dirtySpecular = true;
    }
  }

  function onTouchStart(e) {
    if (!e.touches || !e.touches.length || prefersReducedMotion) return;
    const touch = e.touches[0];
    hasUserMoved = true;
    pointerInside = true;
    target.x = touch.clientX;
    target.y = touch.clientY;
    head.x = touch.clientX;
    head.y = touch.clientY;
    tail.x = touch.clientX;
    tail.y = touch.clientY;
    ripples.push({
      x: touch.clientX,
      y: touch.clientY,
      radius: 10,
      maxRadius: 48,
      alpha: 0.6
    });
    startLoop();
  }

  function onTouchMove(e) {
    if (!e.touches || !e.touches.length || prefersReducedMotion) return;
    const touch = e.touches[0];
    hasUserMoved = true;
    pointerInside = true;
    target.x = touch.clientX;
    target.y = touch.clientY;
    startLoop();
  }

  function onTouchEnd() {
    pointerInside = false;
  }

  function onPointerDown(e) {
    if (e.pointerType === "touch") return;
    const mode = MODES[modeIndex];
    if (mode.scale <= 0 || prefersReducedMotion) return;
    hasUserMoved = true;
    pointerInside = true;
    target.x = e.clientX;
    target.y = e.clientY;
    ripples.push({
      x: e.clientX,
      y: e.clientY,
      radius: 10,
      maxRadius: 56 * mode.scale,
      alpha: 0.65
    });
    startLoop();
  }

  function traceLiquidFlameShape(cx, cy, baseRadius, tiltX, tiltY, time, phaseShift, stretch) {
    const steps = isCoarsePointer ? 18 : 24;
    const pts = new Array(steps);

    const moveMag = Math.hypot(tiltX, tiltY);
    const dirX = moveMag > 0.5 ? -tiltX / moveMag : 0;
    const dirY = moveMag > 0.5 ? -tiltY / moveMag : -1;

    const flowWeight = Math.min(1, moveMag / 24);
    const tipX = dirX * flowWeight;
    const tipY = -1 * (1 - flowWeight * 0.72) + dirY * flowWeight * 0.72;

    for (let i = 0; i < steps; i++) {
      const angle = (i / steps) * Math.PI * 2;
      const cosA = Math.cos(angle);
      const sinA = Math.sin(angle);

      const align = cosA * tipX + sinA * tipY;
      const plumeBoost = Math.max(0, align);
      const plumeFactor = Math.pow(plumeBoost, 2.1) * (0.48 + stretch * 0.65);
      const waistPinch = align > 0.25 ? -0.1 * Math.sin(align * Math.PI) : 0;

      const wave =
        Math.sin(angle * 3 - time * 3.1 + phaseShift) * 0.08 +
        Math.cos(angle * 2 + time * 2.2 + phaseShift * 1.4) * 0.065 +
        Math.sin(angle * 5 - time * 4.4 + phaseShift * 0.7) * 0.03;

      const r = baseRadius * (1 + plumeFactor + waistPinch + wave);
      pts[i] = {
        x: cx + cosA * r,
        y: cy + sinA * r
      };
    }

    ctx.beginPath();
    const firstMidX = (pts[steps - 1].x + pts[0].x) * 0.5;
    const firstMidY = (pts[steps - 1].y + pts[0].y) * 0.5;
    ctx.moveTo(firstMidX, firstMidY);

    for (let i = 0; i < steps; i++) {
      const next = pts[(i + 1) % steps];
      const midX = (pts[i].x + next.x) * 0.5;
      const midY = (pts[i].y + next.y) * 0.5;
      ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
    }
    ctx.closePath();
  }

  let lastTime = performance.now();

  function tick(now) {
    if (document.hidden) {
      rafId = null;
      return;
    }

    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const time = now * 0.001;

    if (dirtySpecular) {
      dirtySpecular = false;
      updateGlassSpecular(lastClient.x, lastClient.y);
    }

    if (!hasUserMoved && !isCoarsePointer) {
      target.x = width * (width >= 980 ? 0.68 : 0.5) + Math.cos(time * 0.75) * 42;
      target.y = height * 0.42 + Math.sin(time * 1.05) * 26;
    }

    const headEase = 1 - Math.exp(-13.5 * dt);
    const tailEase = 1 - Math.exp(-6.2 * dt);
    const underlayEase = 1 - Math.exp(-8.0 * dt);

    head.x += (target.x - head.x) * headEase;
    head.y += (target.y - head.y) * headEase;

    tail.x += (head.x - tail.x) * tailEase;
    tail.y += (head.y - tail.y) * tailEase;

    underlayPos.x += (head.x - underlayPos.x) * underlayEase;
    underlayPos.y += (head.y - underlayPos.y) * underlayEase;

    hoverBoost += (hoverTarget - hoverBoost) * (1 - Math.exp(-10 * dt));
    const visTarget = pointerInside ? 1 : 0;
    visibilityAlpha += (visTarget - visibilityAlpha) * (1 - Math.exp(-9 * dt));

    const lagX = head.x - tail.x;
    const lagY = head.y - tail.y;
    const lagSpeed = Math.hypot(lagX, lagY);
    speedEnergy += (Math.min(1.6, lagSpeed / 26) - speedEnergy) * (1 - Math.exp(-8 * dt));

    const mode = MODES[modeIndex];
    const viewportFactor = width >= 2000 ? 1.28 : width <= 640 ? 0.85 : 1.0;

    if (underlay && !isCoarsePointer) {
      if (mode.scale <= 0 || visibilityAlpha < 0.02) {
        underlay.style.opacity = "0";
      } else {
        const uScale = (1 + hoverBoost * 0.16 + speedEnergy * 0.12) * mode.scale * viewportFactor;
        underlay.style.opacity = String(Math.min(1, mode.alpha * 0.92 * visibilityAlpha));
        underlay.style.transform =
          "translate3d(" +
          underlayPos.x.toFixed(1) +
          "px, " +
          underlayPos.y.toFixed(1) +
          "px, 0) translate(-50%, -50%) scale(" +
          uScale.toFixed(3) +
          ")";
      }
    }

    ctx.clearRect(0, 0, width, height);

    if (mode.scale > 0 && visibilityAlpha > 0.02 && !prefersReducedMotion) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";

      const scale = mode.scale * viewportFactor * (1 + hoverBoost * 0.24);
      const alphaMul = mode.alpha * visibilityAlpha;

      const haloX = head.x - lagX * 0.28;
      const haloY = head.y - lagY * 0.28 - 4;
      const haloRadius = (58 + speedEnergy * 16) * scale;
      const haloGrad = ctx.createRadialGradient(haloX, haloY, 2, haloX, haloY, haloRadius);
      haloGrad.addColorStop(0, "rgba(41, 115, 85, " + (0.38 * alphaMul).toFixed(3) + ")");
      haloGrad.addColorStop(0.5, "rgba(30, 77, 63, " + (0.22 * alphaMul).toFixed(3) + ")");
      haloGrad.addColorStop(1, "rgba(30, 77, 63, 0)");
      ctx.fillStyle = haloGrad;
      ctx.beginPath();
      ctx.arc(haloX, haloY, haloRadius, 0, Math.PI * 2);
      ctx.fill();

      const bodyRadius = (23 + speedEnergy * 4) * scale;
      const bodyX = head.x - lagX * 0.1;
      const bodyY = head.y - lagY * 0.1;
      traceLiquidFlameShape(bodyX, bodyY, bodyRadius, lagX, lagY, time, 0, speedEnergy);

      const bodyGrad = ctx.createRadialGradient(
        head.x,
        head.y + 2,
        2,
        bodyX - lagX * 0.2,
        bodyY - lagY * 0.2 - bodyRadius * 0.35,
        bodyRadius * 1.95
      );
      bodyGrad.addColorStop(0, "rgba(221, 230, 99, " + Math.min(1, 0.72 * alphaMul).toFixed(3) + ")");
      bodyGrad.addColorStop(0.36, "rgba(41, 115, 85, " + Math.min(1, 0.78 * alphaMul).toFixed(3) + ")");
      bodyGrad.addColorStop(0.82, "rgba(30, 77, 63, " + Math.min(1, 0.36 * alphaMul).toFixed(3) + ")");
      bodyGrad.addColorStop(1, "rgba(30, 77, 63, 0)");
      ctx.fillStyle = bodyGrad;
      ctx.fill();

      const coreRadius = (12.5 + hoverBoost * 2.5) * scale;
      traceLiquidFlameShape(head.x, head.y, coreRadius, lagX, lagY, time * 1.18, 1.9, speedEnergy * 0.8);

      const coreGrad = ctx.createRadialGradient(
        head.x,
        head.y,
        1,
        head.x - lagX * 0.12,
        head.y - coreRadius * 0.3,
        coreRadius * 1.65
      );
      coreGrad.addColorStop(0, "rgba(247, 251, 201, " + Math.min(1, 0.92 * alphaMul).toFixed(3) + ")");
      coreGrad.addColorStop(0.45, "rgba(221, 230, 99, " + Math.min(1, 0.72 * alphaMul).toFixed(3) + ")");
      coreGrad.addColorStop(1, "rgba(41, 115, 85, 0)");
      ctx.fillStyle = coreGrad;
      ctx.fill();

      if (pointerInside) {
        wispCooldown -= dt;
        if ((lagSpeed > 4 || (!isCoarsePointer && Math.random() < 0.14)) && wispCooldown <= 0 && wisps.length < 8) {
          wispCooldown = 0.06;
          wisps.push({
            x: head.x + (Math.random() - 0.5) * 12,
            y: head.y + (Math.random() - 0.5) * 10,
            vx: -lagX * 0.04 + (Math.random() - 0.5) * 14,
            vy: -24 - Math.random() * 24 - lagY * 0.04,
            radius: (3.2 + Math.random() * 3.8) * scale,
            life: 1
          });
        }
      }

      for (let i = wisps.length - 1; i >= 0; i--) {
        const w = wisps[i];
        w.x += w.vx * dt;
        w.y += w.vy * dt;
        w.life -= dt * 1.65;
        if (w.life <= 0) {
          wisps.splice(i, 1);
          continue;
        }
        const wr = w.radius * (0.4 + 0.6 * w.life);
        const wg = ctx.createRadialGradient(w.x, w.y, 0.5, w.x, w.y, wr * 2.2);
        wg.addColorStop(0, "rgba(221, 230, 99, " + (0.5 * w.life * alphaMul).toFixed(3) + ")");
        wg.addColorStop(0.55, "rgba(41, 115, 85, " + (0.35 * w.life * alphaMul).toFixed(3) + ")");
        wg.addColorStop(1, "rgba(30, 77, 63, 0)");
        ctx.fillStyle = wg;
        ctx.beginPath();
        ctx.arc(w.x, w.y, wr * 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += (rp.maxRadius - rp.radius) * (1 - Math.exp(-9 * dt));
        rp.alpha -= dt * 1.45;
        if (rp.alpha <= 0.02) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = "rgba(221, 230, 99, " + (rp.alpha * 0.7).toFixed(3) + ")";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    } else if (ripples.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.radius += (rp.maxRadius - rp.radius) * (1 - Math.exp(-9 * dt));
        rp.alpha -= dt * 1.65;
        if (rp.alpha <= 0.02) {
          ripples.splice(i, 1);
          continue;
        }
        ctx.strokeStyle = "rgba(221, 230, 99, " + (rp.alpha * 0.7).toFixed(3) + ")";
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, rp.radius, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    }

    // On touchscreens, sleep at 0% CPU/GPU once fadeout & ripples complete
    if (isCoarsePointer && !pointerInside && visibilityAlpha <= 0.02 && wisps.length === 0 && ripples.length === 0) {
      ctx.clearRect(0, 0, width, height);
      rafId = null;
      return;
    }

    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (rafId !== null || document.hidden) return;
    lastTime = performance.now();
    rafId = requestAnimationFrame(tick);
  }

  function init() {
    resize();
    refreshGlassCards();
    window.addEventListener("resize", resize, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("mouseleave", function () {
      if (hasUserMoved) pointerInside = false;
    });
    document.addEventListener("mouseenter", function () {
      if (!isCoarsePointer) {
        pointerInside = true;
        startLoop();
      }
    });
    document.addEventListener("visibilitychange", function () {
      if (!document.hidden && !isCoarsePointer) startLoop();
    });

    window.addEventListener("sovereign:rendered", refreshGlassCards);

    if (!isCoarsePointer) {
      startLoop();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
