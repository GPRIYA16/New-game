(() => {
  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");

  const startOverlay = document.getElementById("startOverlay");
  const gameOverOverlay = document.getElementById("gameOverOverlay");
  const startBtn = document.getElementById("startBtn");
  const restartBtn = document.getElementById("restartBtn");
  const scoreVal = document.getElementById("scoreVal");
  const syncVal = document.getElementById("syncVal");
  const integrityVal = document.getElementById("integrityVal");
  const finalScoreText = document.getElementById("finalScoreText");

  const W = canvas.width;
  const H = canvas.height;

  const state = {
    running: false,
    score: 0,
    integrity: 100,
    syncScore: 100,
    beatPhase: 0,
    beatBpm: 92,
    chuteBalance: 0.5, // 0 = all Alpha (left), 1 = all Beta (right)
    chuteAlphaLoad: 50,
    chuteBetaLoad: 50,
    selectedDial: 0,
    probe: { x: W / 2, y: H * 0.72, radius: 12 },
    dials: [],
    fractures: [],
    particles: [],
    keys: {},
    lastTime: 0,
    fractureTimer: 0,
    flashMsg: "",
    flashTimer: 0,
    tutorialActive: true
  };

  function initDials() {
    const positions = [
      { x: W * 0.25, y: H * 0.34, phaseOffset: 0.0, speed: 1.0, label: "VALVE 1" },
      { x: W * 0.50, y: H * 0.28, phaseOffset: 0.33, speed: 1.15, label: "VALVE 2" },
      { x: W * 0.75, y: H * 0.34, phaseOffset: 0.66, speed: 1.3, label: "VALVE 3" }
    ];
    state.dials = positions.map((p, idx) => ({
      id: idx,
      x: p.x,
      y: p.y,
      radius: 64,
      angle: p.phaseOffset * Math.PI * 2,
      splitAngle: null,
      targetAngle: -Math.PI / 2,
      speed: p.speed,
      label: p.label,
      synced: false,
      cooldown: 0
    }));
  }

  function resetGame() {
    state.score = 0;
    state.integrity = 100;
    state.syncScore = 100;
    state.beatPhase = 0;
    state.chuteBalance = 0.5;
    state.chuteAlphaLoad = 50;
    state.chuteBetaLoad = 50;
    state.selectedDial = 0;
    state.probe.x = W / 2;
    state.probe.y = H * 0.72;
    state.fractures = [];
    state.particles = [];
    state.fractureTimer = 1.2;
    state.tutorialActive = true;
    state.flashMsg = "TUTORIAL: SYNC VALVE 1 ON THE MASTER BEAT";
    state.flashTimer = 2.2;
    initDials();
    updateHud();
  }

  function updateHud() {
    scoreVal.textContent = Math.floor(state.score);
    syncVal.textContent = `${Math.max(0, Math.round(state.syncScore))}%`;
    integrityVal.textContent = `${Math.max(0, Math.round(state.integrity))}%`;
  }

  function spawnParticles(x, y, color, count = 14) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const sp = 40 + Math.random() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        color
      });
    }
  }

  function triggerSplit(dialIndex) {
    if (!state.running) return;
    const dial = state.dials[dialIndex];
    if (!dial) return;

    dial.splitAngle = dial.angle;
    const beatDist = Math.abs(Math.sin(state.beatPhase * Math.PI));
    const angleDiff = Math.abs(Math.atan2(Math.sin(dial.angle - dial.targetAngle), Math.cos(dial.angle - dial.targetAngle)));

    const onBeat = beatDist < 0.35 || beatDist > 0.65;
    const aligned = angleDiff < 0.55;

    if (onBeat && aligned) {
      dial.synced = true;
      dial.cooldown = 1.6;
      state.score += 150;
      state.syncScore = Math.min(100, state.syncScore + 8);
      if (state.tutorialActive) {
        state.tutorialActive = false;
        state.flashMsg = "SYNCED! FROST FRACTURES NOW ACTIVE";
      } else {
        state.flashMsg = `${dial.label} SPLIT SYNCED +150`;
      }
      state.flashTimer = 1.2;
      spawnParticles(dial.x, dial.y, "#5ce1e6", 18);
    } else if (aligned || onBeat) {
      state.score += 50;
      state.flashMsg = `${dial.label} PARTIAL SYNC +50`;
      state.flashTimer = 0.9;
      spawnParticles(dial.x, dial.y, "#ffb347", 10);
    } else {
      state.syncScore = Math.max(0, state.syncScore - 7);
      state.integrity = Math.max(0, state.integrity - 4);
      state.flashMsg = `${dial.label} DESYNC!`;
      state.flashTimer = 0.9;
      spawnParticles(dial.x, dial.y, "#ff5c77", 10);
    }
  }

  function spawnFracture() {
    const side = Math.random() < 0.5 ? 0 : 1;
    const x = side === 0 ? 120 + Math.random() * (W - 240) : state.probe.x + (Math.random() - 0.5) * 180;
    const y = 90 + Math.random() * (H - 220);
    state.fractures.push({
      x: Math.max(80, Math.min(W - 80, x)),
      y,
      radius: 18 + Math.random() * 20,
      warnTime: 0.9,
      activeTime: 2.2,
      hitCooldown: 0
    });
  }

  function startGame() {
    resetGame();
    state.running = true;
    startOverlay.classList.add("hidden");
    gameOverOverlay.classList.add("hidden");
  }

  function endGame() {
    state.running = false;
    finalScoreText.textContent = `Final Score: ${Math.floor(state.score)}`;
    gameOverOverlay.classList.remove("hidden");
  }

  startBtn.addEventListener("click", startGame);
  restartBtn.addEventListener("click", startGame);

  window.addEventListener("keydown", (e) => {
    state.keys[e.code] = true;
    if (!state.running) return;
    if (e.code === "Digit1") {
      state.selectedDial = 0;
      triggerSplit(0);
    } else if (e.code === "Digit2") {
      state.selectedDial = 1;
      triggerSplit(1);
    } else if (e.code === "Digit3") {
      state.selectedDial = 2;
      triggerSplit(2);
    } else if (e.code === "Space") {
      e.preventDefault();
      triggerSplit(state.selectedDial);
      state.selectedDial = (state.selectedDial + 1) % state.dials.length;
    }
  });

  window.addEventListener("keyup", (e) => {
    state.keys[e.code] = false;
  });

  function mapPointerToCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = W / rect.width;
    const scaleY = H / rect.height;
    return {
      x: Math.max(0, Math.min(W, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(H, (clientY - rect.top) * scaleY))
    };
  }

  canvas.addEventListener("mousemove", (e) => {
    const pt = mapPointerToCanvas(e.clientX, e.clientY);
    state.probe.x = pt.x;
    state.probe.y = pt.y;
  });

  canvas.addEventListener("mousedown", (e) => {
    if (!state.running) return;
    const pt = mapPointerToCanvas(e.clientX, e.clientY);
    for (const d of state.dials) {
      if (Math.hypot(pt.x - d.x, pt.y - d.y) <= d.radius + 12) {
        state.selectedDial = d.id;
        triggerSplit(d.id);
        break;
      }
    }
  });

  function update(dt) {
    if (!state.running) return;

    // Master beat
    const beatsPerSec = state.beatBpm / 60;
    state.beatPhase = (state.beatPhase + dt * beatsPerSec) % 1;

    // Chute balancing controls
    if (state.keys["KeyA"] || state.keys["ArrowLeft"]) {
      state.chuteBalance = Math.max(0.05, state.chuteBalance - dt * 0.65);
    }
    if (state.keys["KeyD"] || state.keys["ArrowRight"]) {
      state.chuteBalance = Math.min(0.95, state.chuteBalance + dt * 0.65);
    }

    // Competing output chutes drift & throughput
    const demandA = 28 + Math.sin(performance.now() * 0.0011) * 14;
    const demandB = 28 + Math.cos(performance.now() * 0.0013) * 14;
    const supplyA = (1 - state.chuteBalance) * 60;
    const supplyB = state.chuteBalance * 60;

    state.chuteAlphaLoad = Math.max(0, Math.min(100, state.chuteAlphaLoad + (supplyA - demandA) * dt * 0.5));
    state.chuteBetaLoad = Math.max(0, Math.min(100, state.chuteBetaLoad + (supplyB - demandB) * dt * 0.5));

    if (state.chuteAlphaLoad < 12 || state.chuteAlphaLoad > 92 || state.chuteBetaLoad < 12 || state.chuteBetaLoad > 92) {
      state.integrity = Math.max(0, state.integrity - dt * 6.5);
    } else {
      state.score += dt * 18;
    }

    // Update chronograph dials
    for (const d of state.dials) {
      d.angle += dt * d.speed * 2.1;
      if (d.cooldown > 0) {
        d.cooldown -= dt;
        if (d.cooldown <= 0) d.synced = false;
      }
    }

    // Update brittle frost fractures (inactive during tutorial)
    if (!state.tutorialActive) {
      state.fractureTimer -= dt;
      if (state.fractureTimer <= 0) {
        spawnFracture();
        state.fractureTimer = 1.6;
      }

      for (let i = state.fractures.length - 1; i >= 0; i--) {
        const f = state.fractures[i];
        if (f.warnTime > 0) {
          f.warnTime -= dt;
        } else {
          f.activeTime -= dt;
          if (f.hitCooldown > 0) f.hitCooldown -= dt;
          const dist = Math.hypot(state.probe.x - f.x, state.probe.y - f.y);
          if (dist < f.radius + state.probe.radius && f.hitCooldown <= 0) {
            state.integrity = Math.max(0, state.integrity - 14);
            f.hitCooldown = 0.6;
            state.flashMsg = "FROST FRACTURE HIT! -14% INTEGRITY";
            state.flashTimer = 1.0;
            spawnParticles(state.probe.x, state.probe.y, "#ff5c77", 16);
          }
          if (f.activeTime <= 0) {
            state.fractures.splice(i, 1);
          }
        }
      }
    }

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      if (p.life <= 0) state.particles.splice(i, 1);
    }

    if (state.flashTimer > 0) state.flashTimer -= dt;

    updateHud();
    if (state.integrity <= 0) {
      endGame();
    }
  }

  function draw() {
    ctx.fillStyle = "#030910";
    ctx.fillRect(0, 0, W, H);

    // Muted cryogenic vault background panels & grid (low contrast)
    ctx.fillStyle = "rgba(8, 20, 32, 0.55)";
    ctx.fillRect(24, 48, W - 48, H - 140);
    ctx.strokeStyle = "rgba(92, 225, 230, 0.04)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Master beat pulse bar at top
    const beatPulse = Math.max(0, 1 - Math.abs(state.beatPhase - 0.5) * 2);
    ctx.fillStyle = `rgba(92, 225, 230, ${0.15 + beatPulse * 0.45})`;
    ctx.fillRect(W * 0.2, 22, W * 0.6, 10);
    ctx.fillStyle = "#5ce1e6";
    ctx.fillRect(W * 0.2 + state.beatPhase * (W * 0.6) - 4, 18, 8, 18);

    // Draw Frost Valve Chronograph Arrays
    for (const d of state.dials) {
      const isSelected = d.id === state.selectedDial;
      ctx.save();
      ctx.translate(d.x, d.y);

      ctx.beginPath();
      ctx.arc(0, 0, d.radius, 0, Math.PI * 2);
      ctx.fillStyle = d.synced ? "rgba(92, 225, 230, 0.14)" : "rgba(13, 29, 44, 0.85)";
      ctx.fill();
      ctx.lineWidth = isSelected ? 3 : 2;
      ctx.strokeStyle = d.synced ? "#5ce1e6" : isSelected ? "#ffb347" : "#245274";
      ctx.stroke();

      // Target sync sector
      ctx.beginPath();
      ctx.arc(0, 0, d.radius - 6, d.targetAngle - 0.35, d.targetAngle + 0.35);
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(92, 225, 230, 0.7)";
      ctx.stroke();

      // Split lap hand (ghost)
      if (d.splitAngle !== null) {
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(d.splitAngle) * (d.radius - 14), Math.sin(d.splitAngle) * (d.radius - 14));
        ctx.strokeStyle = "rgba(255, 179, 71, 0.6)";
        ctx.lineWidth = 2;
        ctx.stroke();
      }

      // Main rotating lap hand
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(d.angle) * (d.radius - 10), Math.sin(d.angle) * (d.radius - 10));
      ctx.strokeStyle = "#e6f7ff";
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = "#b8f2ff";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(d.label, 0, d.radius + 20);
      ctx.restore();
    }

    // Draw Brittle Frost Fractures
    for (const f of state.fractures) {
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.warnTime > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(255, 179, 71, 0.7)";
        ctx.setLineDash([5, 5]);
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const r = i % 2 === 0 ? f.radius : f.radius * 0.55;
          if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        }
        ctx.closePath();
        ctx.fillStyle = "rgba(255, 92, 119, 0.25)";
        ctx.fill();
        ctx.strokeStyle = "#ff5c77";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      ctx.restore();
    }

    // Draw Cryo-Probe (player cursor)
    ctx.beginPath();
    ctx.arc(state.probe.x, state.probe.y, state.probe.radius, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(92, 225, 230, 0.28)";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#5ce1e6";
    ctx.stroke();

    // Draw Competing Output Chutes at bottom
    drawChute(90, H - 76, 300, 28, "CHUTE ALPHA", state.chuteAlphaLoad);
    drawChute(W - 390, H - 76, 300, 28, "CHUTE BETA", state.chuteBetaLoad);

    // Balance diverter indicator
    ctx.fillStyle = "#7aa3be";
    ctx.font = "11px Segoe UI, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(`FLOW DIVERTER: ${Math.round((1 - state.chuteBalance) * 100)}% A / ${Math.round(state.chuteBalance * 100)}% B`, W / 2, H - 24);

    // Particles
    for (const p of state.particles) {
      ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
      ctx.fillStyle = p.color;
      ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
    }
    ctx.globalAlpha = 1;

    // Tutorial first-interaction hint (removed after first successful sync)
    if (state.running && state.tutorialActive && state.dials[0]) {
      const d0 = state.dials[0];
      ctx.fillStyle = "#ffb347";
      ctx.font = "bold 12px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("HINT: PRESS [1] OR [SPACE] ON THE BEAT", d0.x, d0.y - d0.radius - 14);
    }

    // Flash message
    if (state.flashTimer > 0 && state.flashMsg) {
      ctx.fillStyle = "#e6f7ff";
      ctx.font = "bold 14px Segoe UI, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(state.flashMsg, W / 2, H - 105);
    }
  }

  function drawChute(x, y, w, h, label, load) {
    ctx.fillStyle = "rgba(13, 29, 44, 0.9)";
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = "#1e425e";
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, w, h);

    const danger = load < 15 || load > 90;
    ctx.fillStyle = danger ? "#ff5c77" : "#5ce1e6";
    ctx.fillRect(x + 3, y + 3, ((w - 6) * load) / 100, h - 6);

    ctx.fillStyle = "#e6f7ff";
    ctx.font = "bold 11px Segoe UI, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`${label}: ${Math.round(load)}%`, x, y - 6);
  }

  function loop(timestamp) {
    const dt = Math.min(0.05, (timestamp - (state.lastTime || timestamp)) / 1000);
    state.lastTime = timestamp;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  initDials();
  requestAnimationFrame(loop);
})();
