(() => {
  "use strict";

  const VIEW_W = 960;
  const VIEW_H = 540;
  const GRAVITY = 1450;
  const MOVE_SPEED = 265;
  const JUMP_VEL = -575;
  const COYOTE_TIME = 0.11;
  const JUMP_BUFFER = 0.12;
  const STORAGE_KEY = "polaris_quest_save_v1";

  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  // UI elements
  const hudLives = document.getElementById("hud-lives");
  const hudScore = document.getElementById("hud-score");
  const hudKeys = document.getElementById("hud-keys");
  const hudAngle = document.getElementById("hud-angle");
  const hudTimer = document.getElementById("hud-timer");
  const hudTimerPill = document.getElementById("hud-timer-pill");
  const hudBridges = document.getElementById("hud-bridges");
  const hudPlaster = document.getElementById("hud-plaster");
  const hudCrumble = document.getElementById("hud-crumble");
  const hudCrumblePill = document.getElementById("hud-crumble-pill");
  const hudLevel = document.getElementById("hud-level");
  const btnMute = document.getElementById("btn-mute");
  const btnRestart = document.getElementById("btn-restart");
  const btnPause = document.getElementById("btn-pause");

  const overlays = {
    title: document.getElementById("overlay-title"),
    levels: document.getElementById("overlay-levels"),
    instructions: document.getElementById("overlay-instructions"),
    settings: document.getElementById("overlay-settings"),
    exit: document.getElementById("overlay-exit"),
    pause: document.getElementById("overlay-pause"),
    clear: document.getElementById("overlay-level-clear"),
    gameover: document.getElementById("overlay-gameover"),
    victory: document.getElementById("overlay-victory")
  };
  const levelSelectCards = document.getElementById("level-select-cards");

  const btnMenuMusic = document.getElementById("btn-menu-music");
  const btnMenuSound = document.getElementById("btn-menu-sound");
  const settingDifficulty = document.getElementById("setting-difficulty");
  const settingMusicVol = document.getElementById("setting-music-vol");
  const settingSfxVol = document.getElementById("setting-sfx-vol");
  const settingShake = document.getElementById("setting-shake");
  const settingFps = document.getElementById("setting-fps");

  let settings = {
    difficulty: "normal",
    shake: true,
    showFps: false
  };
  let fpsValue = 60;
  let fpsAccum = 0;
  let fpsFrames = 0;

  function getStartingLives() {
    if (settings.difficulty === "easy") return 5;
    if (settings.difficulty === "hard") return 2;
    return 3;
  }

  function syncAudioButtons() {
    const soundOn = !window.soundFX.muted;
    btnMute.textContent = soundOn ? "🔊" : "🔇";
    if (btnMenuSound) {
      btnMenuSound.classList.toggle("active", soundOn);
      btnMenuSound.setAttribute("aria-pressed", String(soundOn));
      btnMenuSound.textContent = soundOn ? "🔊 Sound: On" : "🔇 Sound: Off";
    }
    if (btnMenuMusic) {
      const musicOn = window.soundFX.musicEnabled;
      btnMenuMusic.classList.toggle("active", musicOn);
      btnMenuMusic.setAttribute("aria-pressed", String(musicOn));
      btnMenuMusic.textContent = musicOn ? "🎵 Music: On" : "🎵 Music: Off";
    }
  }

  const levelGrid = document.getElementById("level-grid");
  const pauseLevelName = document.getElementById("pause-level-name");
  const clearTitle = document.getElementById("clear-title");
  const clearStars = document.getElementById("clear-stars");
  const clearScore = document.getElementById("clear-score");
  const clearStress = document.getElementById("clear-stress");
  const clearGems = document.getElementById("clear-gems");
  const clearTime = document.getElementById("clear-time");
  const gameoverScore = document.getElementById("gameover-score");
  const gameoverCollapsed = document.getElementById("gameover-collapsed");
  const gameoverIncomplete = document.getElementById("gameover-incomplete");
  const gameoverTime = document.getElementById("gameover-time");
  const victoryScore = document.getElementById("victory-score");
  const victoryBest = document.getElementById("victory-best");

  // Input state
  const keys = { left: false, right: false, down: false, jump: false, jumpPressed: false, rotLeft: false, rotRight: false, scan: false };

  // Polariscope state
  const polariscope = {
    angle: 0,       // target radians
    displayAngle: 0,// smoothly interpolated radians
    scanning: false,
    usingMouse: false,
    mouseX: VIEW_W / 2,
    mouseY: VIEW_H / 2
  };

  // Save data
  let saveData = loadSave();
  function loadSave() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          unlocked: Math.min(window.LEVELS.length, Math.max(1, parsed.unlocked || 1)),
          bestScore: parsed.bestScore || 0,
          levelBest: parsed.levelBest || {},
          levelStars: parsed.levelStars || {},
          completedLevels: parsed.completedLevels || [],
          achievements: parsed.achievements || []
        };
      }
    } catch {}
    return {
      unlocked: 1,
      bestScore: 0,
      levelBest: {},
      levelStars: {},
      completedLevels: [],
      achievements: []
    };
  }
  function persistSave() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saveData));
    } catch {}
  }

  // Game state
  let mode = "title"; // title | playing | paused | clear | gameover | victory
  let levelIndex = 0;
  let score = 0;
  let lives = 3;
  let time = 0;
  let shakeTime = 0;
  let shakeMag = 0;
  let cameraX = 0;
  let cameraY = 0;
  let level = null;
  let player = null;
  let platforms = [];
  let hazards = [];
  let coins = [];
  let gems = [];
  let levelKeys = [];
  let enemies = [];
  let plasterStations = [];
  let particles = [];
  let ambientParticles = [];
  let keysCollected = 0;
  let gemsCollected = 0;
  let collapsedCount = 0;
  let levelTimer = null;

  function showOverlay(name) {
    Object.values(overlays).forEach(el => el.classList.remove("active"));
    if (name && overlays[name]) {
      overlays[name].classList.add("active");
    }
  }

  const ACHIEVEMENTS = [
    { id: "first_step",     label: "First Realm Cleared" },
    { id: "perfect_align",  label: "Perfect Optical Alignment" },
    { id: "stress_det",     label: "Accurate Stress Detector" },
    { id: "bridge_master",  label: "Safe Bridge Navigator" },
    { id: "crumble_surv",   label: "Crumbling Tile Survivor" },
    { id: "plaster_master", label: "Lime Plaster Artisan" },
    { id: "polaris_master", label: "Conqueror of All 5 Realms" }
  ];

  function renderAchievementsBar() {
    const bar = document.getElementById("achievements-bar");
    if (!bar) return;
    const unlocked = saveData.achievements || [];
    bar.innerHTML = ACHIEVEMENTS.map(a => {
      const has = unlocked.includes(a.id);
      return `<span style="font-size:0.72rem;font-weight:700;padding:4px 9px;border-radius:999px;border:1px solid ${has ? "#fbbf24" : "rgba(148,163,184,0.22)"};background:${has ? "rgba(251,191,36,0.16)" : "rgba(30,41,59,0.65)"};color:${has ? "#fef08a" : "#94a3b8"};">${has ? "🏆" : "🔒"} ${a.label}</span>`;
    }).join("");
  }

  function renderLevelGrid() {
    if (!levelSelectCards) return;
    levelSelectCards.innerHTML = "";
    renderAchievementsBar();
    window.LEVELS.forEach((lvl, idx) => {
      const locked = idx + 1 > saveData.unlocked;
      const best = (saveData.levelBest && saveData.levelBest[lvl.id]) || 0;
      const stars = (saveData.levelStars && saveData.levelStars[lvl.id]) || 0;
      const starStr = "★".repeat(stars) + "☆".repeat(Math.max(0, 3 - stars));

      const card = document.createElement("div");
      card.className = "ls-card" + (locked ? " locked" : "");
      card.innerHTML = `
        <div class="ls-preview" style="background:linear-gradient(180deg, ${lvl.skyTop} 0%, ${lvl.skyBottom} 70%, ${lvl.groundTop} 100%);">
          <span class="ls-badge-num">LVL ${lvl.id}</span>
          <span class="ls-status ${locked ? "lock" : "open"}">${locked ? "🔒 Locked" : "✓ Open"}</span>
        </div>
        <div class="ls-body">
          <div class="ls-diff">${lvl.difficulty || "Adventure"}</div>
          <div class="ls-name">${lvl.name}</div>
          <div class="ls-desc">${lvl.description || ""}</div>
          <div class="ls-meta">
            <span class="ls-stars" title="${stars}/3 Stars">${starStr}</span>
            <span class="ls-best">${best > 0 ? best : "—"}</span>
          </div>
          <button class="ls-play" ${locked ? "disabled" : ""}>${locked ? "Locked" : "Play"}</button>
        </div>
      `;
      const playBtn = card.querySelector(".ls-play");
      if (!locked && playBtn) {
        playBtn.addEventListener("click", () => {
          window.soundFX.unlock();
          startGame(idx);
        });
      }
      levelSelectCards.appendChild(card);
    });
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(VIEW_W * dpr);
    canvas.height = Math.floor(VIEW_H * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  function loadLevel(idx, keepScore = true) {
    levelIndex = idx;
    const def = window.LEVELS[idx];
    level = def;
    if (window.soundFX && window.soundFX.setTheme) window.soundFX.setTheme(idx);
    if (!keepScore) {
      score = 0;
      lives = getStartingLives();
    }

    platforms = def.platforms.map(p => ({
      ...p,
      baseX: p.x,
      baseY: p.y,
      dx: 0,
      dy: 0,
      phase: Math.random() * Math.PI * 2,
      triggered: false,
      broken: false,
      timer: 0,
      optAngle: p.type === "bridge" ? ((p.x * 0.013) % Math.PI) : 0,
      optSolved: false,
      nodes: p.type === "bridge"
        ? [
            { rx: p.w * 0.3, detected: false },
            { rx: p.w * 0.7, detected: false }
          ]
        : []
    }));

    plasterStations = (def.plasterStations || []).map(s => ({
      ...s,
      used: false,
      glow: Math.random() * Math.PI * 2
    }));

    hazards = def.hazards.map(h => ({ ...h }));
    coins = def.coins.map(([x, y]) => ({ x, y, collected: false, bob: Math.random() * Math.PI * 2 }));
    gems = def.gems.map(([x, y]) => ({ x, y, collected: false, bob: Math.random() * Math.PI * 2 }));
    levelKeys = def.keys.map(([x, y]) => ({ x, y, collected: false, bob: Math.random() * Math.PI * 2 }));
    enemies = def.enemies.map(e => ({
      ...e,
      vx: e.speed,
      baseY: e.y,
      alive: true,
      phase: Math.random() * Math.PI * 2
    }));

    keysCollected = 0;
    gemsCollected = 0;
    collapsedCount = 0;
    levelTimer = def.timeLimit ? def.timeLimit : null;
    particles = [];
    shakeTime = 0;

    player = {
      x: def.spawn.x,
      y: def.spawn.y,
      w: 28,
      h: 38,
      vx: 0,
      vy: 0,
      facing: 1,
      onGround: false,
      onIce: false,
      coyote: 0,
      jumpBuffer: 0,
      invuln: 0,
      squashX: 1,
      squashY: 1,
      runAnim: 0
    };

    initAmbient(def.ambient);
    cameraX = Math.max(0, Math.min(def.width - VIEW_W, player.x - VIEW_W * 0.35));
    cameraY = Math.max(0, Math.min(def.height - VIEW_H, player.y - VIEW_H * 0.55));
    updateHUD();
  }

  function initAmbient(type) {
    ambientParticles = [];
    const count = type === "stars" ? 55 : type === "snow" ? 45 : 28;
    for (let i = 0; i < count; i++) {
      ambientParticles.push({
        x: Math.random() * VIEW_W,
        y: Math.random() * VIEW_H,
        r: type === "stars" ? 1 + Math.random() * 2 : 1.5 + Math.random() * 2.5,
        vx: type === "dust" ? 18 + Math.random() * 24 : type === "snow" ? -12 + Math.random() * 24 : -8 + Math.random() * 16,
        vy: type === "ember" ? -(20 + Math.random() * 35) : type === "snow" ? 28 + Math.random() * 32 : -8 + Math.random() * 16,
        alpha: 0.25 + Math.random() * 0.65,
        twinkle: Math.random() * Math.PI * 2
      });
    }
  }

  function updateHUD() {
    hudLives.textContent = lives;
    hudScore.textContent = score;
    hudKeys.textContent = `${keysCollected}/${levelKeys.length}`;
    if (hudAngle) hudAngle.textContent = `${Math.round(((polariscope.angle * 180) / Math.PI + 360) % 360)}°`;
    if (hudTimerPill && hudTimer) {
      if (levelTimer !== null) {
        hudTimerPill.style.display = "inline-flex";
        hudTimer.textContent = `${Math.ceil(levelTimer)}s`;
      } else {
        hudTimerPill.style.display = "none";
      }
    }
    if (hudBridges) {
      const bridgeList = platforms.filter(p => p.type === "bridge");
      const solved = bridgeList.filter(p => p.optSolved).length;
      hudBridges.textContent = `${solved}/${bridgeList.length}`;
    }
    if (hudPlaster) {
      const used = plasterStations.filter(s => s.used).length;
      hudPlaster.textContent = `${used}/${plasterStations.length}`;
    }
    if (hudCrumblePill && hudCrumble) {
      const activeUnstable = platforms.find(p => p.type === "unstable" && p.triggered && !p.broken);
      if (activeUnstable) {
        hudCrumblePill.style.display = "inline-flex";
        hudCrumble.textContent = `${Math.max(0, 2.0 - activeUnstable.timer).toFixed(1)}s`;
      } else {
        hudCrumblePill.style.display = "none";
      }
    }
    hudLevel.textContent = `Level ${level.id} · ${level.name}`;
  }

  function spawnParticles(x, y, color, count = 10, speed = 140) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const mag = speed * (0.35 + Math.random() * 0.75);
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * mag,
        vy: Math.sin(angle) * mag - 40,
        life: 0.35 + Math.random() * 0.35,
        maxLife: 0.7,
        r: 2.5 + Math.random() * 3.5,
        color
      });
    }
  }

  function addShake(mag = 6, duration = 0.2) {
    if (!settings.shake) return;
    shakeMag = Math.max(shakeMag, mag);
    shakeTime = Math.max(shakeTime, duration);
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function showGameOver() {
    if (window.soundFX && window.soundFX.defeat) window.soundFX.defeat();
    mode = "gameover";
    const missingKeys = Math.max(0, levelKeys.length - keysCollected);
    const missingBridges = platforms.filter(p => p.type === "bridge" && !p.optSolved).length;
    gameoverScore.textContent = score;
    if (gameoverCollapsed) gameoverCollapsed.textContent = collapsedCount;
    if (gameoverIncomplete) gameoverIncomplete.textContent = `${missingKeys + missingBridges}`;
    if (gameoverTime) gameoverTime.textContent = levelTimer !== null ? `${Math.ceil(levelTimer)}s` : "∞";
    showOverlay("gameover");
  }

  function hurtPlayer() {
    if (player.invuln > 0) return;
    window.soundFX.hurt();
    lives -= 1;
    addShake(8, 0.28);
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, "#fb7185", 16, 170);
    updateHUD();

    if (lives <= 0) {
      showGameOver();
      return;
    }

    // Respawn at start of level with brief invulnerability
    player.x = level.spawn.x;
    player.y = level.spawn.y;
    player.vx = 0;
    player.vy = 0;
    player.invuln = 1.6;
  }

  let toastTimer = 0;
  let toastText = "";

  function unlockAchievement(id, label) {
    if (!saveData.achievements) saveData.achievements = [];
    if (saveData.achievements.includes(id)) return;
    saveData.achievements.push(id);
    toastText = `🏆 Achievement: ${label}`;
    toastTimer = 3.2;
    persistSave();
  }

  function completeLevel() {
    window.soundFX.portal();
    score += 250 + lives * 50;
    const earnedStars = gems.length > 0 && gemsCollected >= gems.length ? 3 : gemsCollected >= 1 ? 2 : 1;
    if (!saveData.levelBest) saveData.levelBest = {};
    if (!saveData.levelStars) saveData.levelStars = {};
    if (!saveData.completedLevels) saveData.completedLevels = [];
    if (!saveData.completedLevels.includes(level.id)) {
      saveData.completedLevels.push(level.id);
    }
    if (score > (saveData.levelBest[level.id] || 0)) {
      saveData.levelBest[level.id] = score;
    }
    if (earnedStars > (saveData.levelStars[level.id] || 0)) {
      saveData.levelStars[level.id] = earnedStars;
    }
    if (score > saveData.bestScore) {
      saveData.bestScore = score;
    }
    // Check 7 unlockable achievements
    if (level.id === 1) unlockAchievement("first_step", "First Realm Cleared");
    const bridgeList = platforms.filter(p => p.type === "bridge");
    if (bridgeList.length > 0 && bridgeList.every(p => p.optSolved)) {
      unlockAchievement("perfect_align", "Perfect Optical Alignment");
      unlockAchievement("bridge_master", "Safe Bridge Navigator");
    }
    if (bridgeList.some(p => p.nodes && p.nodes.some(n => n.detected))) {
      unlockAchievement("stress_det", "Accurate Stress Detector");
    }
    if (collapsedCount > 0) {
      unlockAchievement("crumble_surv", "Crumbling Tile Survivor");
    }
    if (plasterStations.length > 0 && plasterStations.every(s => s.used)) {
      unlockAchievement("plaster_master", "Lime Plaster Artisan");
    }
    if (saveData.completedLevels.length >= window.LEVELS.length) {
      unlockAchievement("polaris_master", "Conqueror of All 5 Realms");
    }
    if (levelIndex + 1 >= saveData.unlocked && levelIndex + 2 <= window.LEVELS.length) {
      saveData.unlocked = levelIndex + 2;
    }
    persistSave();
    updateHUD();

    if (levelIndex >= window.LEVELS.length - 1) {
      window.soundFX.victory();
      mode = "victory";
      victoryScore.textContent = score;
      victoryBest.textContent = saveData.bestScore;
      showOverlay("victory");
    } else {
      mode = "clear";
      const bridgeList = platforms.filter(p => p.type === "bridge");
      const solved = bridgeList.filter(p => p.optSolved).length;
      clearTitle.textContent = `${level.name} Cleared!`;
      if (clearStars) clearStars.textContent = "★".repeat(earnedStars) + "☆".repeat(Math.max(0, 3 - earnedStars));
      clearScore.textContent = score;
      if (clearStress) clearStress.textContent = `${solved}/${bridgeList.length}`;
      clearGems.textContent = `${gemsCollected}/${gems.length}`;
      if (clearTime) clearTime.textContent = levelTimer !== null ? `${Math.ceil(levelTimer)}s` : "∞";
      showOverlay("clear");
    }
  }

  function update(dt) {
    time += dt;

    // Update ambient particles even on title screen
    for (const p of ambientParticles) {
      p.twinkle += dt * 2.5;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.x < -10) p.x = VIEW_W + 10;
      if (p.x > VIEW_W + 10) p.x = -10;
      if (p.y < -10) p.y = VIEW_H + 10;
      if (p.y > VIEW_H + 10) p.y = -10;
    }

    if (mode !== "playing") return;

    if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

    if (levelTimer !== null) {
      levelTimer = Math.max(0, levelTimer - dt);
      if (levelTimer <= 0) {
        showGameOver();
        return;
      }
    }

    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
    }

    // Polariscope rotation (keyboard Q/E overrides mouse)
    if (keys.rotLeft) {
      polariscope.angle -= 2.4 * dt;
      polariscope.usingMouse = false;
    }
    if (keys.rotRight) {
      polariscope.angle += 2.4 * dt;
      polariscope.usingMouse = false;
    }
    if (polariscope.usingMouse) {
      const pxWorld = player.x + player.w / 2 - cameraX;
      const pyWorld = player.y + player.h / 2 - cameraY;
      polariscope.angle = Math.atan2(polariscope.mouseY - pyWorld, polariscope.mouseX - pxWorld);
    }
    // Smooth angular interpolation for fluid lens rotation
    let dAng = polariscope.angle - polariscope.displayAngle;
    while (dAng > Math.PI) dAng -= Math.PI * 2;
    while (dAng < -Math.PI) dAng += Math.PI * 2;
    polariscope.displayAngle += dAng * Math.min(1, dt * 12);
    polariscope.scanning = keys.scan;
    if (hudAngle) {
      hudAngle.textContent = `${Math.round(((polariscope.angle * 180) / Math.PI + 360) % 360)}°`;
    }
    if (hudTimerPill && hudTimer && levelTimer !== null) {
      hudTimer.textContent = `${Math.ceil(levelTimer)}s`;
    }
    if (hudCrumblePill && hudCrumble) {
      const activeUnstable = platforms.find(p => p.type === "unstable" && p.triggered && !p.broken);
      if (activeUnstable) {
        hudCrumblePill.style.display = "inline-flex";
        hudCrumble.textContent = `${Math.max(0, 2.0 - activeUnstable.timer).toFixed(1)}s`;
      } else {
        hudCrumblePill.style.display = "none";
      }
    }

    // Move platforms & update unstable scaffold floors
    for (const plat of platforms) {
      const oldX = plat.x;
      const oldY = plat.y;
      if (plat.type === "moving") {
        const s = Math.sin(time * plat.speed + plat.phase);
        if (plat.moveX) plat.x = plat.baseX + s * plat.moveX;
        if (plat.moveY) plat.y = plat.baseY + s * plat.moveY;
      } else if (plat.type === "unstable") {
        if (plat.broken) {
          plat.timer -= dt;
          if (plat.timer <= 0) {
            plat.broken = false;
            plat.triggered = false;
            plat.timer = 0;
          }
        } else if (plat.triggered) {
          plat.timer += dt;
          if (Math.random() < 0.25 + (plat.timer / 2.0) * 0.55) {
            spawnParticles(plat.x + Math.random() * plat.w, plat.y + plat.h, "#d6b88d", 1, 55);
          }
          if (plat.timer >= 2.0) {
            plat.broken = true;
            plat.timer = 3.2;
            collapsedCount += 1;
            if (window.soundFX.collapse) window.soundFX.collapse();
            spawnParticles(plat.x + plat.w / 2, plat.y + plat.h / 2, "#a16207", 20, 150);
            spawnParticles(plat.x + plat.w / 2, plat.y + plat.h / 2, "#fef3c7", 8, 120);
            addShake(4, 0.16);
          }
        }
      }
      plat.dx = plat.x - oldX;
      plat.dy = plat.y - oldY;
    }

    // Player horizontal input
    const moveDir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (moveDir !== 0) {
      player.facing = moveDir;
      const accel = player.onIce ? 420 : 2100;
      player.vx += (moveDir * MOVE_SPEED - player.vx) * Math.min(1, (accel * dt) / MOVE_SPEED);
      player.runAnim += dt * 11;
    } else {
      const friction = player.onIce ? 2.2 : 14;
      player.vx -= player.vx * Math.min(1, friction * dt);
      if (Math.abs(player.vx) < 4) player.vx = 0;
    }

    // Coyote & Jump Buffer
    if (player.onGround) {
      player.coyote = COYOTE_TIME;
    } else {
      player.coyote = Math.max(0, player.coyote - dt);
    }

    if (keys.jumpPressed) {
      player.jumpBuffer = JUMP_BUFFER;
      keys.jumpPressed = false;
    } else {
      player.jumpBuffer = Math.max(0, player.jumpBuffer - dt);
    }

    if (player.jumpBuffer > 0 && player.coyote > 0) {
      player.vy = JUMP_VEL;
      player.onGround = false;
      player.coyote = 0;
      player.jumpBuffer = 0;
      player.squashX = 0.78;
      player.squashY = 1.24;
      window.soundFX.jump();
      spawnParticles(player.x + player.w / 2, player.y + player.h, "rgba(255,255,255,0.7)", 6, 80);
    }

    // Gravity
    player.vy = Math.min(820, player.vy + GRAVITY * dt);

    // Horizontal move & collide
    player.x += player.vx * dt;
    if (player.x < 0) { player.x = 0; player.vx = 0; }
    if (player.x + player.w > level.width) { player.x = level.width - player.w; player.vx = 0; }

    for (const plat of platforms) {
      if (plat.broken) continue;
      if (plat.type === "bridge" && (!plat.optSolved || (keys.down && player.onGround))) continue;
      if (rectsOverlap(player, plat)) {
        if (player.vx > 0) {
          player.x = plat.x - player.w;
        } else if (player.vx < 0) {
          player.x = plat.x + plat.w;
        }
        player.vx = 0;
      }
    }

    // Vertical move & collide
    const wasGround = player.onGround;
    player.onGround = false;
    player.onIce = false;
    player.y += player.vy * dt;

    for (const plat of platforms) {
      if (plat.broken) continue;
      if (plat.type === "bridge" && (!plat.optSolved || (keys.down && player.onGround))) continue;
      if (rectsOverlap(player, plat)) {
        if (player.vy >= 0) {
          player.y = plat.y - player.h;
          player.vy = 0;
          player.onGround = true;
          player.onIce = plat.type === "ice";
          if (plat.type === "unstable" && !plat.triggered) {
            plat.triggered = true;
            plat.timer = 0;
            if (window.soundFX.crack) window.soundFX.crack();
          }
          // Carry player on moving platform
          player.x += plat.dx;
          if (!wasGround) {
            player.squashX = 1.22;
            player.squashY = 0.8;
          }
        } else {
          player.y = plat.y + plat.h;
          player.vy = 0;
        }
      }
    }

    // Relax squash & stretch
    player.squashX += (1 - player.squashX) * Math.min(1, dt * 14);
    player.squashY += (1 - player.squashY) * Math.min(1, dt * 14);

    if (player.invuln > 0) {
      player.invuln = Math.max(0, player.invuln - dt);
    }

    // Fall out of bounds
    if (player.y > level.height + 60) {
      hurtPlayer();
    }

    // Hazards
    for (const h of hazards) {
      if (rectsOverlap(player, h)) {
        hurtPlayer();
        break;
      }
    }

    // Coins
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const c of coins) {
      if (c.collected) continue;
      if (Math.hypot(px - c.x, py - c.y) < 26) {
        c.collected = true;
        score += 50;
        window.soundFX.coin();
        spawnParticles(c.x, c.y, "#fde047", 8, 120);
        updateHUD();
      }
    }

    // Gems
    for (const g of gems) {
      if (g.collected) continue;
      if (Math.hypot(px - g.x, py - g.y) < 28) {
        g.collected = true;
        gemsCollected += 1;
        score += 150;
        window.soundFX.gem();
        spawnParticles(g.x, g.y, "#38bdf8", 14, 150);
        updateHUD();
      }
    }

    // Keys
    for (const k of levelKeys) {
      if (k.collected) continue;
      if (Math.hypot(px - k.x, py - k.y) < 30) {
        k.collected = true;
        keysCollected += 1;
        score += 200;
        window.soundFX.key();
        spawnParticles(k.x, k.y, "#fbbf24", 18, 170);
        updateHUD();
      }
    }

    // Lime plaster stations
    for (const s of plasterStations) {
      s.glow += dt * 3;
      if (!s.used && Math.hypot(px - s.x, py - (s.y - 26)) < 38) {
        s.used = true;
        score += 175;
        window.soundFX.gem();
        spawnParticles(s.x, s.y - 32, "#fef3c7", 18, 155);
        spawnParticles(s.x, s.y - 32, "#fde68a", 10, 120);
        updateHUD();
      }
    }

    // Interactive polariscope detection points on transparent bridges
    if (polariscope.scanning) {
      for (const plat of platforms) {
        if (plat.type !== "bridge" || !plat.nodes) continue;
        for (const node of plat.nodes) {
          if (node.detected) continue;
          const nx = plat.x + node.rx;
          const ny = plat.y + plat.h / 2;
          const dx = nx - px;
          const dy = ny - py;
          const dist = Math.hypot(dx, dy);
          if (dist < 260) {
            const ang = Math.atan2(dy, dx);
            let diff = Math.abs(ang - polariscope.angle);
            if (diff > Math.PI) diff = Math.PI * 2 - diff;
            if (diff < 0.42) {
              node.detected = true;
              score += 100;
              if (window.soundFX.detect) window.soundFX.detect();
              spawnParticles(nx, ny, "#38bdf8", 12, 130);
              spawnParticles(nx, ny, "#fde047", 6, 95);
              updateHUD();
            }
          }
        }
      }
    }

    // Enemies
    for (const e of enemies) {
      if (!e.alive) continue;
      e.phase += dt * 3;
      e.x += e.vx * dt;
      if (e.x < e.minX) { e.x = e.minX; e.vx = Math.abs(e.speed); }
      if (e.x > e.maxX) { e.x = e.maxX; e.vx = -Math.abs(e.speed); }
      if (e.floatY) {
        e.y = e.baseY + Math.sin(e.phase) * e.floatY;
      }

      const er = { x: e.x - 16, y: e.y - 16, w: 32, h: 30 };
      if (rectsOverlap(player, er)) {
        // Stomp check
        if (player.vy > 0 && player.y + player.h - player.vy * dt <= e.y + 4) {
          e.alive = false;
          player.vy = JUMP_VEL * 0.72;
          score += 120;
          window.soundFX.stomp();
          addShake(4, 0.14);
          spawnParticles(e.x, e.y, "#f472b6", 14, 160);
          updateHUD();
        } else {
          hurtPlayer();
        }
      }
    }

    // Portal
    const portalUnlocked = keysCollected >= levelKeys.length;
    if (portalUnlocked) {
      const dist = Math.hypot(px - level.portal.x, py - level.portal.y);
      if (dist < 42) {
        completeLevel();
        return;
      }
    }

    // Particles
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 380 * dt;
    }

    // Smooth camera
    const targetCamX = Math.max(0, Math.min(level.width - VIEW_W, player.x + player.w / 2 - VIEW_W * 0.42));
    const targetCamY = Math.max(0, Math.min(level.height - VIEW_H, player.y - VIEW_H * 0.56));
    cameraX += (targetCamX - cameraX) * Math.min(1, dt * 6);
    cameraY += (targetCamY - cameraY) * Math.min(1, dt * 5);
  }

  function drawBackground() {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
    grad.addColorStop(0, level.skyTop);
    grad.addColorStop(1, level.skyBottom);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    // Celestial body
    const orbX = VIEW_W * 0.78 - cameraX * 0.04;
    const orbY = 95;
    const orbColor = level.biome === "ember" ? "rgba(251,146,60,0.28)" :
                     level.biome === "citadel" ? "rgba(199,210,254,0.35)" :
                     "rgba(254,240,138,0.28)";
    ctx.fillStyle = orbColor;
    ctx.beginPath();
    ctx.arc(orbX, orbY, 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = level.biome === "citadel" ? "#e0e7ff" : "#fef9c3";
    ctx.beginPath();
    ctx.arc(orbX, orbY, 34, 0, Math.PI * 2);
    ctx.fill();

    // Far mountains parallax
    ctx.fillStyle = level.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W + 40; x += 40) {
      const worldX = x + cameraX * 0.18;
      const h = 150 + Math.sin(worldX * 0.005) * 45 + Math.cos(worldX * 0.011) * 28;
      ctx.lineTo(x, VIEW_H - h);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();

    // Near hills parallax
    ctx.fillStyle = level.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, VIEW_H);
    for (let x = 0; x <= VIEW_W + 40; x += 40) {
      const worldX = x + cameraX * 0.35;
      const h = 90 + Math.sin(worldX * 0.008 + 1.5) * 30 + Math.cos(worldX * 0.016) * 18;
      ctx.lineTo(x, VIEW_H - h);
    }
    ctx.lineTo(VIEW_W, VIEW_H);
    ctx.closePath();
    ctx.fill();

    // Ambient particles (drifting dust, embers, snow, pollen, stars)
    for (const p of ambientParticles) {
      const a = p.alpha * (0.65 + 0.35 * Math.sin(p.twinkle));
      ctx.fillStyle = level.ambient === "ember" ? `rgba(251,146,60,${a})` :
                      level.ambient === "pollen" ? `rgba(254,240,138,${a})` :
                      `rgba(255,255,255,${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle atmospheric vignette framing the dome
    const vig = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.38, VIEW_W / 2, VIEW_H / 2, VIEW_W * 0.65);
    vig.addColorStop(0, "rgba(0, 0, 0, 0)");
    vig.addColorStop(1, "rgba(5, 8, 20, 0.38)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }

  function drawRenaissanceBackdrop() {
    ctx.save();

    // Biome-specific volumetric dome light shafts
    const shaftColor =
      level.biome === "canyon" ? "rgba(251, 191, 36, 0.08)" :
      level.biome === "frost"  ? "rgba(186, 230, 253, 0.1)" :
      level.biome === "ember"  ? "rgba(249, 115, 22, 0.1)" :
      level.biome === "citadel"? "rgba(165, 180, 252, 0.11)" :
                                 "rgba(254, 249, 195, 0.08)";
    ctx.fillStyle = shaftColor;
    for (let i = 0; i < 4; i++) {
      const sx = ((i * 290 - cameraX * 0.12) % (VIEW_W + 260) + (VIEW_W + 260)) % (VIEW_W + 260) - 130;
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx + 68, 0);
      ctx.lineTo(sx + 165, VIEW_H);
      ctx.lineTo(sx - 25, VIEW_H);
      ctx.closePath();
      ctx.fill();
    }

    // Distinct architectural dome ribbing per biome
    ctx.globalAlpha = 0.22;
    const panelW = level.biome === "citadel" ? 120 : level.biome === "canyon" ? 160 : 140;
    const offset = -(cameraX * 0.25) % panelW;
    const trimColor =
      level.biome === "frost"  ? "#bae6fd" :
      level.biome === "ember"  ? "#fb923c" :
      level.biome === "citadel"? "#c7d2fe" : "#fde68a";

    for (let x = offset - panelW; x < VIEW_W + panelW; x += panelW) {
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 12, 120, panelW - 24, VIEW_H - 170);

      // Unique mosaic motif per Renaissance dome
      ctx.fillStyle = trimColor;
      const cx = x + panelW / 2;
      if (level.biome === "frost") {
        // Hexagonal frost rosette
        ctx.beginPath();
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2;
          const rx = cx + Math.cos(ang) * 24;
          const ry = 205 + Math.sin(ang) * 24;
          if (a === 0) ctx.moveTo(rx, ry);
          else ctx.lineTo(rx, ry);
        }
        ctx.closePath();
        ctx.fill();
      } else if (level.biome === "ember") {
        // Volcanic sunburst medallion
        ctx.beginPath();
        ctx.arc(cx, 205, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeRect(cx - 26, 179, 52, 52);
      } else if (level.biome === "citadel") {
        // Polaris 4-point star
        ctx.beginPath();
        ctx.moveTo(cx, 170);
        ctx.lineTo(cx + 8, 198);
        ctx.lineTo(cx + 34, 205);
        ctx.lineTo(cx + 8, 212);
        ctx.lineTo(cx, 240);
        ctx.lineTo(cx - 8, 212);
        ctx.lineTo(cx - 34, 205);
        ctx.lineTo(cx - 8, 198);
        ctx.closePath();
        ctx.fill();
      } else {
        // Classic diamond mosaic (meadow & canyon)
        ctx.beginPath();
        ctx.moveTo(cx, 165);
        ctx.lineTo(cx + 24, 210);
        ctx.lineTo(cx, 255);
        ctx.lineTo(cx - 24, 210);
        ctx.closePath();
        ctx.fill();
      }

      // Arch crown
      ctx.beginPath();
      ctx.arc(cx, 120, panelW / 2 - 12, Math.PI, 0);
      ctx.stroke();
    }

    // Decorative fluted marble pillars in parallax
    ctx.globalAlpha = 0.32;
    const pillarGap = level.biome === "ember" ? 240 : 280;
    const pOff = -(cameraX * 0.42) % pillarGap;
    for (let x = pOff - pillarGap; x < VIEW_W + pillarGap; x += pillarGap) {
      const grad = ctx.createLinearGradient(x, 0, x + 36, 0);
      if (level.biome === "ember") {
        grad.addColorStop(0, "#57534e");
        grad.addColorStop(0.5, "#a8a29e");
        grad.addColorStop(1, "#44403c");
      } else if (level.biome === "citadel") {
        grad.addColorStop(0, "#4338ca");
        grad.addColorStop(0.5, "#c7d2fe");
        grad.addColorStop(1, "#312e81");
      } else {
        grad.addColorStop(0, "#cbd5e1");
        grad.addColorStop(0.5, "#f8fafc");
        grad.addColorStop(1, "#94a3b8");
      }
      ctx.fillStyle = grad;
      ctx.fillRect(x, 70, 36, VIEW_H - 70);
      ctx.strokeStyle = "rgba(15, 23, 42, 0.25)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(x + 9, 86); ctx.lineTo(x + 9, VIEW_H);
      ctx.moveTo(x + 18, 86); ctx.lineTo(x + 18, VIEW_H);
      ctx.moveTo(x + 27, 86); ctx.lineTo(x + 27, VIEW_H);
      ctx.stroke();
      ctx.fillStyle = trimColor;
      ctx.fillRect(x - 8, 56, 52, 14);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillRect(x - 4, 70, 44, 10);
    }
    ctx.restore();
  }

  function drawPlasterStations() {
    for (const s of plasterStations) {
      const pulse = 0.65 + 0.35 * Math.sin(s.glow);
      ctx.save();
      ctx.translate(s.x, s.y);

      if (!s.used) {
        ctx.fillStyle = `rgba(254, 243, 199, ${0.24 * pulse})`;
        ctx.beginPath();
        ctx.arc(0, -28, 32 + pulse * 4, 0, Math.PI * 2);
        ctx.fill();
      }

      // Wooden scaffold workbench
      ctx.fillStyle = "#78350f";
      ctx.fillRect(-26, -24, 52, 8);
      ctx.fillRect(-22, -16, 7, 16);
      ctx.fillRect(15, -16, 7, 16);

      // Lime plaster basin
      ctx.fillStyle = s.used ? "#94a3b8" : "#fefce8";
      ctx.beginPath();
      ctx.roundRect(-16, -34, 32, 12, 4);
      ctx.fill();
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Label
      if (!s.used) {
        ctx.fillStyle = "#fde68a";
        ctx.font = "bold 10px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("LIME", 0, -42);
      }

      ctx.restore();
    }
  }

  function drawPlatforms() {
    for (const p of platforms) {
      if (p.broken) continue;
      let x = p.x;
      let y = p.y;
      if (p.type === "unstable" && p.triggered) {
        const ratio = Math.min(1, p.timer / 2.0);
        const amp = 1.5 + ratio * 4.5;
        x += (Math.random() - 0.5) * amp * 2;
        y += (Math.random() - 0.5) * amp;
      }

      if (p.type === "ice") {
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(x, y, p.w, p.h);
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(x, y, p.w, 8);
      } else if (p.type === "bridge") {
        // Transparent glass Renaissance bridge — solidifies when optically verified
        const verified = p.optSolved;
        ctx.fillStyle = verified
          ? "rgba(186, 230, 253, 0.42)"
          : "rgba(186, 230, 253, 0.14)";
        ctx.fillRect(x, y, p.w, p.h);

        // Diagonal optical pattern
        ctx.save();
        ctx.beginPath();
        ctx.rect(x, y, p.w, p.h);
        ctx.clip();
        ctx.fillStyle = verified
          ? "rgba(255, 255, 255, 0.22)"
          : "rgba(255, 255, 255, 0.08)";
        const sheenOff = (time * 28) % 36;
        for (let ox = x - 36 + sheenOff; ox < x + p.w + 36; ox += 36) {
          ctx.beginPath();
          ctx.moveTo(ox, y);
          ctx.lineTo(ox + 12, y);
          ctx.lineTo(ox - 4, y + p.h);
          ctx.lineTo(ox - 16, y + p.h);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();

        // Top specular rim & gilded frame (dashed when unverified)
        ctx.save();
        if (!verified) ctx.setLineDash([7, 5]);
        ctx.fillStyle = verified ? "rgba(253, 224, 71, 0.65)" : "rgba(255, 255, 255, 0.25)";
        ctx.fillRect(x, y, p.w, 4);
        ctx.strokeStyle = verified ? "rgba(253, 224, 138, 0.95)" : "rgba(148, 163, 184, 0.55)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, p.w, p.h);
        ctx.restore();

        // Glass pane dividers
        ctx.strokeStyle = verified ? "rgba(253, 230, 138, 0.75)" : "rgba(148, 163, 184, 0.3)";
        ctx.beginPath();
        for (let gx = x + 36; gx < x + p.w - 10; gx += 36) {
          ctx.moveTo(gx, y);
          ctx.lineTo(gx, y + p.h);
        }
        ctx.stroke();

        // Safe / Uncalibrated indicator
        if (!verified && !polariscope.scanning) {
          ctx.fillStyle = "rgba(186, 230, 253, 0.78)";
          ctx.font = "bold 9px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("SCAN TO SOLIDIFY", x + p.w / 2, y - 8);
        }

        // Interactive polariscope detection points
        if (p.nodes) {
          for (const node of p.nodes) {
            const nx = x + node.rx;
            const ny = y + p.h / 2;
            const pulse = 0.6 + 0.4 * Math.sin(time * 5 + nx * 0.05);
            ctx.beginPath();
            ctx.arc(nx, ny, node.detected ? 5 : 5 + pulse * 2, 0, Math.PI * 2);
            ctx.fillStyle = node.detected ? "#fde047" : polariscope.scanning ? "#f472b6" : "rgba(56, 189, 248, 0.7)";
            ctx.fill();
            ctx.strokeStyle = node.detected ? "#fef9c3" : "#e0f2fe";
            ctx.lineWidth = 1.5;
            ctx.stroke();
          }
        }
      } else if (p.type === "unstable") {
        // Cracked wooden scaffold plank with 2.0s countdown warning
        const ratio = p.triggered ? Math.min(1, p.timer / 2.0) : 0;
        const flash = p.triggered && Math.sin(time * (14 + ratio * 24)) > 0;
        ctx.fillStyle = p.triggered ? (flash ? "#dc2626" : "#b45309") : "#92400e";
        ctx.fillRect(x, y, p.w, p.h);
        ctx.fillStyle = p.triggered ? "#fb923c" : "#d97706";
        ctx.fillRect(x, y, p.w, 6);
        ctx.strokeStyle = "#451a03";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + p.w * 0.35, y);
        ctx.lineTo(x + p.w * 0.42, y + p.h * 0.6);
        ctx.lineTo(x + p.w * 0.38, y + p.h);
        ctx.moveTo(x + p.w * 0.72, y);
        ctx.lineTo(x + p.w * 0.66, y + p.h * 0.55);
        ctx.stroke();

        // Warning countdown bar
        if (p.triggered) {
          const remain = Math.max(0, 1 - ratio);
          ctx.fillStyle = "rgba(15, 23, 42, 0.65)";
          ctx.fillRect(x + 4, y - 8, p.w - 8, 5);
          ctx.fillStyle = remain > 0.4 ? "#fbbf24" : "#f43f5e";
          ctx.fillRect(x + 4, y - 8, (p.w - 8) * remain, 5);
        }
      } else if (p.type === "moving") {
        ctx.fillStyle = "#475569";
        ctx.fillRect(x, y, p.w, p.h);
        ctx.fillStyle = "#38bdf8";
        ctx.fillRect(x, y, p.w, 6);
        ctx.fillStyle = "#94a3b8";
        ctx.fillRect(x + 8, y + p.h - 6, p.w - 16, 4);
      } else {
        ctx.fillStyle = level.groundBody;
        ctx.fillRect(x, y, p.w, p.h);
        ctx.fillStyle = level.groundTop;
        ctx.fillRect(x, y, p.w, 9);
      }
      if (p.type !== "bridge") {
        ctx.strokeStyle = "rgba(0,0,0,0.22)";
        ctx.lineWidth = 2;
        ctx.strokeRect(x, y, p.w, p.h);
      }
    }
  }

  function drawHazards() {
    for (const h of hazards) {
      if (h.type === "lava") {
        ctx.fillStyle = "#ea580c";
        ctx.fillRect(h.x, h.y, h.w, h.h);
        ctx.fillStyle = "#fde047";
        for (let x = h.x; x < h.x + h.w; x += 26) {
          const wave = Math.sin(time * 5 + x * 0.08) * 4;
          ctx.fillRect(x, h.y + wave, 16, 6);
        }
      } else {
        ctx.fillStyle = "#e2e8f0";
        const step = 18;
        for (let x = h.x; x < h.x + h.w; x += step) {
          const w = Math.min(step, h.x + h.w - x);
          ctx.beginPath();
          ctx.moveTo(x, h.y + h.h);
          ctx.lineTo(x + w / 2, h.y);
          ctx.lineTo(x + w, h.y + h.h);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
  }

  function drawCollectibles() {
    // Coins
    for (const c of coins) {
      if (c.collected) continue;
      const y = c.y + Math.sin(time * 4 + c.bob) * 4;
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.arc(c.x, y, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Gems
    for (const g of gems) {
      if (g.collected) continue;
      const y = g.y + Math.sin(time * 3.5 + g.bob) * 5;
      ctx.save();
      ctx.translate(g.x, y);
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.moveTo(0, -13);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 13);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    // Keys
    for (const k of levelKeys) {
      if (k.collected) continue;
      const y = k.y + Math.sin(time * 4 + k.bob) * 6;
      ctx.save();
      ctx.translate(k.x, y);
      ctx.fillStyle = "#fde047";
      ctx.shadowColor = "#fbbf24";
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(-5, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(1, -2.5, 14, 5);
      ctx.fillRect(9, 2, 3, 5);
      ctx.fillRect(13, 2, 3, 4);
      ctx.restore();
    }
  }

  function drawPortal() {
    const p = level.portal;
    const unlocked = keysCollected >= levelKeys.length;
    ctx.save();
    ctx.translate(p.x, p.y);

    // Outer glow
    const radius = 34 + Math.sin(time * 4) * 3;
    ctx.fillStyle = unlocked ? "rgba(56, 189, 248, 0.25)" : "rgba(148, 163, 184, 0.16)";
    ctx.beginPath();
    ctx.ellipse(0, 0, radius, radius * 1.25, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ring
    ctx.strokeStyle = unlocked ? "#38bdf8" : "#64748b";
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 26, 36, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Core
    ctx.fillStyle = unlocked ? "#0ea5e9" : "#1e293b";
    ctx.beginPath();
    ctx.ellipse(0, 0, 20, 29, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!unlocked) {
      ctx.fillStyle = "#fde047";
      ctx.font = "bold 16px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚷", 0, 2);
    } else {
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 12, time * 5, time * 5 + Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawEnemies() {
    for (const e of enemies) {
      if (!e.alive) continue;
      ctx.save();
      ctx.translate(e.x, e.y);

      if (e.type === "slime") {
        const sq = Math.sin(time * 7 + e.phase) * 2;
        ctx.fillStyle = "#34d399";
        ctx.beginPath();
        ctx.arc(0, 2, 14 + sq * 0.5, Math.PI, 0);
        ctx.lineTo(14 + sq * 0.5, 14);
        ctx.lineTo(-(14 + sq * 0.5), 14);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === "bat") {
        const wing = Math.sin(time * 14 + e.phase) * 10;
        ctx.fillStyle = "#a855f7";
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(-22, -8 + wing);
        ctx.lineTo(-10, 8);
        ctx.lineTo(0, 10);
        ctx.lineTo(10, 8);
        ctx.lineTo(22, -8 + wing);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === "beetle") {
        ctx.fillStyle = "#0ea5e9";
        ctx.beginPath();
        ctx.roundRect(-15, -10, 30, 22, 8);
        ctx.fill();
        ctx.fillStyle = "#e0f2fe";
        ctx.fillRect(-10, -8, 20, 5);
      } else if (e.type === "wisp") {
        ctx.fillStyle = "#fb923c";
        ctx.shadowColor = "#f97316";
        ctx.shadowBlur = 14;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fef08a";
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Sentinel
        ctx.fillStyle = "#f43f5e";
        ctx.fillRect(-14, -14, 28, 28);
        ctx.fillStyle = "#1e293b";
        ctx.fillRect(-10, -8, 20, 8);
      }

      // Eyes
      ctx.shadowBlur = 0;
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(-6, -3, 4, 4);
      ctx.fillRect(3, -3, 4, 4);
      ctx.restore();
    }
  }

  function drawPlayer() {
    if (player.invuln > 0 && Math.floor(player.invuln * 14) % 2 === 0) return;

    const cx = player.x + player.w / 2;
    const by = player.y + player.h;

    ctx.save();
    ctx.translate(cx, by);
    ctx.scale(player.facing * player.squashX, player.squashY);

    // Scarf / cape
    const wave = Math.sin(time * 10 + (Math.abs(player.vx) > 20 ? 2 : 0)) * 5;
    ctx.fillStyle = "#f43f5e";
    ctx.beginPath();
    ctx.moveTo(-4, -22);
    ctx.lineTo(-22, -16 + wave);
    ctx.lineTo(-18, -8 + wave);
    ctx.lineTo(-2, -14);
    ctx.closePath();
    ctx.fill();

    // Body
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(-12, -26, 24, 22, 6);
    ctx.fill();

    // Head
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.arc(0, -30, 11, 0, Math.PI * 2);
    ctx.fill();

    // Explorer cap
    ctx.fillStyle = "#1e3a8a";
    ctx.beginPath();
    ctx.arc(0, -32, 11, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(-4, -33, 18, 4);

    // Eye
    ctx.fillStyle = "#0f172a";
    ctx.fillRect(4, -31, 3, 4);

    // Boots
    const step = player.onGround && Math.abs(player.vx) > 20 ? Math.sin(player.runAnim) * 4 : 0;
    ctx.fillStyle = "#334155";
    ctx.fillRect(-9 + step, -6, 8, 6);
    ctx.fillRect(1 - step, -6, 8, 6);

    ctx.restore();
  }

  function activateMosaicNetwork() {
    if (mode !== "playing") return;

    if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

    if (levelTimer !== null) {
      levelTimer = Math.max(0, levelTimer - dt);
      if (levelTimer <= 0) {
        showGameOver();
        return;
      }
    }
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    let activatedAny = false;
    for (const s of plasterStations) {
      if (s.used) continue;
      const dist = Math.hypot(px - s.x, py - (s.y - 26));
      if (dist < 170) {
        s.used = true;
        activatedAny = true;
        score += 175;
        spawnParticles(s.x, s.y - 32, "#fef3c7", 18, 155);
        spawnParticles(s.x, s.y - 32, "#38bdf8", 12, 130);
      }
    }
    if (activatedAny) {
      if (window.soundFX.plaster) window.soundFX.plaster();
      updateHUD();
    }
  }

  function drawPolariscopeBeam() {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2 - 4;
    const len = polariscope.scanning ? 270 : 130;
    const spread = polariscope.scanning ? 0.34 : 0.16;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(polariscope.angle);

    // Light cone
    const grad = ctx.createLinearGradient(0, 0, len, 0);
    if (polariscope.scanning) {
      grad.addColorStop(0, "rgba(56, 189, 248, 0.42)");
      grad.addColorStop(0.55, "rgba(192, 132, 252, 0.24)");
      grad.addColorStop(1, "rgba(253, 224, 71, 0)");
    } else {
      grad.addColorStop(0, "rgba(253, 224, 71, 0.22)");
      grad.addColorStop(1, "rgba(56, 189, 248, 0)");
    }

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, len, -spread, spread);
    ctx.closePath();
    ctx.fill();

    // Mounted brass & lime-plaster lens barrel
    ctx.fillStyle = "#fef3c7";
    ctx.fillRect(6, -5, 16, 10);
    ctx.strokeStyle = "#d97706";
    ctx.lineWidth = 2;
    ctx.strokeRect(6, -5, 16, 10);
    // Optical lens tip
    ctx.fillStyle = polariscope.scanning ? "#38bdf8" : "#bae6fd";
    ctx.beginPath();
    ctx.ellipse(23, 0, 3.5, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Optical mirror reflection sparks
    if (polariscope.scanning) {
      ctx.strokeStyle = "rgba(244, 114, 182, 0.8)";
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(len * 0.65, 0, 12, time * 5, time * 5 + Math.PI * 1.2);
      ctx.stroke();
    }

    // Directional chevron at tip
    ctx.fillStyle = polariscope.scanning ? "#f472b6" : "#fde047";
    ctx.beginPath();
    ctx.moveTo(len * 0.78, 0);
    ctx.lineTo(len * 0.78 - 7, -4);
    ctx.lineTo(len * 0.78 - 7, 4);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function drawPolariscopeInstrument() {
    const cx = VIEW_W - 62;
    const cy = VIEW_H - 62;
    const r = 44;

    ctx.save();
    ctx.translate(cx, cy);

    // Outer plaster-mosaic base ring
    ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
    ctx.beginPath();
    ctx.arc(0, 0, r + 6, 0, Math.PI * 2);
    ctx.fill();

    // Mosaic tesserae pattern around bezel with smooth glowing pulse
    const tiles = 12;
    for (let i = 0; i < tiles; i++) {
      const a0 = (i / tiles) * Math.PI * 2 + time * 0.15;
      const a1 = ((i + 0.78) / tiles) * Math.PI * 2 + time * 0.15;
      const glow = 0.65 + 0.35 * Math.sin(time * 4 + i * 0.7);
      ctx.globalAlpha = polariscope.scanning ? glow : 0.85;
      ctx.strokeStyle = i % 3 === 0 ? "#fde047" : i % 3 === 1 ? "#38bdf8" : "#fef3c7";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, r, a0, a1);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;

    // Rotating optical lens & dual mirrors (smoothly interpolated)
    ctx.save();
    ctx.rotate(polariscope.displayAngle);

    // Crossed polarizer bars
    ctx.strokeStyle = "rgba(186, 230, 253, 0.55)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r + 12, 0);
    ctx.lineTo(r - 12, 0);
    ctx.moveTo(0, -r + 14);
    ctx.lineTo(0, r - 14);
    ctx.stroke();

    // Optical mirrors at 45 degrees
    ctx.fillStyle = "#e0f2fe";
    ctx.fillRect(-16, -2, 10, 4);
    ctx.fillRect(6, -2, 10, 4);

    // Directional needle
    ctx.fillStyle = polariscope.scanning ? "#f472b6" : "#fbbf24";
    ctx.beginPath();
    ctx.moveTo(r - 10, 0);
    ctx.lineTo(r - 20, -6);
    ctx.lineTo(r - 20, 6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Glowing central stress-line detector lens
    const pulse = polariscope.scanning ? 0.65 + 0.35 * Math.sin(time * 12) : 0.4;
    ctx.fillStyle = polariscope.scanning
      ? `rgba(244, 114, 182, ${pulse})`
      : "rgba(56, 189, 248, 0.45)";
    ctx.shadowColor = polariscope.scanning ? "#f472b6" : "#38bdf8";
    ctx.shadowBlur = polariscope.scanning ? 16 : 6;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Cardinal direction indicators
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", 0, -r + 9);
    ctx.fillText("S", 0, r - 9);
    ctx.fillText("E", r - 9, 0);
    ctx.fillText("W", -r + 9, 0);

    ctx.restore();
  }

  function drawMosaicNetwork() {
    const active = plasterStations.filter(s => s.used);
    if (active.length === 0) return;

    ctx.save();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.62)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -time * 40;
    ctx.shadowColor = "#38bdf8";
    ctx.shadowBlur = 10;

    ctx.beginPath();
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      if (i < active.length - 1) {
        const b = active[i + 1];
        ctx.moveTo(a.x, a.y - 28);
        ctx.lineTo(b.x, b.y - 28);
      }
      // Link to Polaris portal
      ctx.moveTo(a.x, a.y - 28);
      ctx.lineTo(level.portal.x, level.portal.y);
    }
    ctx.stroke();
    ctx.restore();
  }

  function getOpticalAlignment(platAngle) {
    // Malus's Law: transmitted intensity = cos^2(delta theta)
    const diff = polariscope.angle - platAngle;
    const c = Math.cos(diff);
    return c * c;
  }

  function getLensPositionFactor(plat) {
    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2 - 4;
    const cx = plat.x + plat.w / 2;
    const cy = plat.y + plat.h / 2;
    const dist = Math.hypot(cx - px, cy - py);
    if (dist > 340) return 0;
    const distFactor = Math.max(0, 1 - dist / 340);
    const toBridge = Math.atan2(cy - py, cx - px);
    let aimDiff = Math.abs(toBridge - polariscope.angle);
    if (aimDiff > Math.PI) aimDiff = Math.PI * 2 - aimDiff;
    const aimFactor = Math.max(0, 1 - aimDiff / 0.85);
    return Math.min(1, distFactor * 0.65 + aimFactor * 0.55);
  }

  function drawStressLines() {
    ctx.save();
    for (const p of platforms) {
      if (p.broken) continue;
      if (p.type === "unstable") {
        if (!polariscope.scanning) continue;
        ctx.strokeStyle = `rgba(244, 114, 182, ${0.55 + 0.35 * Math.sin(time * 10)})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        for (let sx = p.x + 12; sx < p.x + p.w - 12; sx += 28) {
          ctx.moveTo(sx, p.y);
          ctx.lineTo(sx + 10, p.y + p.h * 0.5);
          ctx.lineTo(sx - 6, p.y + p.h);
        }
        ctx.stroke();
      } else if (p.type === "bridge") {
        const pol = getOpticalAlignment(p.optAngle);
        const pos = polariscope.scanning ? getLensPositionFactor(p) : 0;
        const intensity = p.optSolved ? 1 : (polariscope.scanning ? pol * Math.max(0.25, pos) : pol * 0.25);
        if (intensity < 0.2) continue;

        const locked = p.optSolved || (polariscope.scanning && pol > 0.88 && pos > 0.35);
        if (locked && !p.optSolved && mode === "playing") {
          p.optSolved = true;
          score += 150;
          if (window.soundFX.bridgeActivate) window.soundFX.bridgeActivate();
          spawnParticles(p.x + p.w / 2, p.y, "#fde047", 14, 140);
          spawnParticles(p.x + p.w / 2, p.y, "#38bdf8", 10, 110);
          updateHUD();
        }

        // Animated polarization wave along bridge
        ctx.strokeStyle = locked
          ? `rgba(253, 224, 71, ${0.78 + 0.22 * Math.sin(time * 10)})`
          : `rgba(56, 189, 248, ${intensity})`;
        ctx.lineWidth = locked ? 3 : 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + p.h);
        ctx.quadraticCurveTo(p.x + p.w / 2, p.y - 16 - intensity * 10, p.x + p.w, p.y + p.h);
        ctx.stroke();

        // Interference fringe pattern inside stress envelope
        if (intensity > 0.45) {
          ctx.strokeStyle = locked ? "rgba(254, 240, 138, 0.55)" : "rgba(192, 132, 252, 0.45)";
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          for (let sx = p.x + 8; sx <= p.x + p.w - 8; sx += 12) {
            const wave = Math.sin((sx - p.x) * 0.12 + time * 6) * (6 * intensity);
            ctx.moveTo(sx, p.y + p.h / 2 - wave);
            ctx.lineTo(sx, p.y + p.h / 2 + wave);
          }
          ctx.stroke();
        }

        // Visual feedback label
        if (polariscope.scanning || p.optSolved) {
          const deg = Math.round(((p.optAngle * 180) / Math.PI + 180) % 180);
          const pct = Math.round(pol * 100);
          ctx.fillStyle = locked ? "#fde047" : "#bae6fd";
          ctx.font = "bold 10px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(
            locked ? `VERIFIED ${deg}°` : `POL ${pct}% · TUNE ${deg}°`,
            p.x + p.w / 2,
            p.y - 20
          );
        }
      }
    }
    ctx.restore();
  }

  function drawTutorials() {
    if (!level.tutorials || level.tutorials.length === 0) return;
    ctx.save();
    ctx.font = "bold 11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (const t of level.tutorials) {
      const bob = Math.sin(time * 2.5 + t.x * 0.01) * 3;
      const w = ctx.measureText(t.text).width + 18;
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.strokeStyle = "rgba(253, 224, 71, 0.7)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.roundRect(t.x - w / 2, t.y - 12 + bob, w, 24, 8);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef9c3";
      ctx.fillText(t.text, t.x, t.y + bob);
    }
    ctx.restore();
  }

  function drawParticles() {
    for (const p of particles) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function render() {
    drawBackground();
    drawRenaissanceBackdrop();

    ctx.save();
    let sx = 0, sy = 0;
    if (shakeTime > 0) {
      sx = (Math.random() - 0.5) * shakeMag * 2;
      sy = (Math.random() - 0.5) * shakeMag * 2;
    }
    ctx.translate(-Math.round(cameraX + sx), -Math.round(cameraY + sy));

    drawPlatforms();
    drawStressLines();
    drawMosaicNetwork();
    drawPlasterStations();
    drawHazards();
    drawPortal();
    drawCollectibles();
    drawEnemies();
    drawPolariscopeBeam();
    drawPlayer();
    drawTutorials();
    drawParticles();

    ctx.restore();

    if (mode === "playing" || mode === "paused") {
      drawPolariscopeInstrument();
    }

    if (levelTimer !== null && (mode === "playing" || mode === "paused")) {
      const secs = Math.ceil(levelTimer);
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.78)";
      ctx.strokeStyle = secs <= 15 ? "#f43f5e" : "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(VIEW_W / 2 - 46, 12, 92, 30, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = secs <= 15 ? "#fda4af" : "#fef08a";
      ctx.font = "bold 15px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(`⏱ ${secs}s`, VIEW_W / 2, 27);
      ctx.restore();
    }

    if (settings.showFps) {
      ctx.save();
      ctx.fillStyle = "rgba(15, 23, 42, 0.72)";
      ctx.fillRect(10, 10, 74, 24);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 12px sans-serif";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.fillText(`FPS: ${fpsValue}`, 18, 22);
      ctx.restore();
    }

    if (toastTimer > 0 && toastText) {
      ctx.save();
      const alpha = Math.min(1, toastTimer * 1.5);
      ctx.globalAlpha = alpha;
      const w = Math.max(240, ctx.measureText(toastText).width + 36);
      ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(VIEW_W / 2 - w / 2, 54, w, 34, 12);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#fef08a";
      ctx.font = "bold 13px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(toastText, VIEW_W / 2, 71);
      ctx.restore();
    }
  }

  // Loop
  let lastTs = 0;
  function loop(ts) {
    const dt = Math.min(0.05, (ts - lastTs) / 1000 || 0);
    lastTs = ts;
    fpsAccum += dt;
    fpsFrames += 1;
    if (fpsAccum >= 0.5) {
      fpsValue = Math.round(fpsFrames / fpsAccum);
      fpsAccum = 0;
      fpsFrames = 0;
    }
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // State transitions
  function startGame(idx = 0) {
    window.soundFX.unlock();
    loadLevel(idx, false);
    mode = "playing";
    showOverlay(null);
  }

  function togglePause() {
    if (mode === "playing") {
      mode = "paused";
      pauseLevelName.textContent = `Level ${level.id} · ${level.name}`;
      showOverlay("pause");
    } else if (mode === "paused") {
      mode = "playing";
      showOverlay(null);
    }
  }

  function goToMenu() {
    mode = "title";
    renderLevelGrid();
    showOverlay("title");
  }

  // Keyboard controls
  window.addEventListener("keydown", e => {
    const code = e.code;
    if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Space"].includes(code)) {
      e.preventDefault();
    }
    if (code === "ArrowLeft" || code === "KeyA") keys.left = true;
    if (code === "ArrowRight" || code === "KeyD") keys.right = true;
    if (code === "ArrowDown" || code === "KeyS") keys.down = true;
    if (code === "KeyQ") keys.rotLeft = true;
    if (code === "KeyE") keys.rotRight = true;
    if (code === "ShiftLeft" || code === "ShiftRight") keys.scan = true;
    if (code === "KeyF") activateMosaicNetwork();
    if (code === "ArrowUp" || code === "KeyW" || code === "Space") {
      if (!keys.jump) keys.jumpPressed = true;
      keys.jump = true;
      window.soundFX.unlock();
    }
    if (code === "KeyP" || code === "Escape") togglePause();
    if (code === "KeyR" && (mode === "playing" || mode === "paused")) {
      loadLevel(levelIndex, true);
      mode = "playing";
      showOverlay(null);
    }
  });

  window.addEventListener("keyup", e => {
    const code = e.code;
    if (code === "ArrowLeft" || code === "KeyA") keys.left = false;
    if (code === "ArrowRight" || code === "KeyD") keys.right = false;
    if (code === "ArrowDown" || code === "KeyS") keys.down = false;
    if (code === "KeyQ") keys.rotLeft = false;
    if (code === "KeyE") keys.rotRight = false;
    if (code === "ShiftLeft" || code === "ShiftRight") keys.scan = false;
    if (code === "ArrowUp" || code === "KeyW" || code === "Space") keys.jump = false;
  });

  // Mouse controls for polariscope aim, stress-line scan, and mosaic activation
  canvas.addEventListener("mousemove", e => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    polariscope.mouseX = ((e.clientX - rect.left) / rect.width) * VIEW_W;
    polariscope.mouseY = ((e.clientY - rect.top) / rect.height) * VIEW_H;
    polariscope.usingMouse = true;
  });
  canvas.addEventListener("mousedown", e => {
    if (mode !== "playing") return;

    if (toastTimer > 0) toastTimer = Math.max(0, toastTimer - dt);

    if (levelTimer !== null) {
      levelTimer = Math.max(0, levelTimer - dt);
      if (levelTimer <= 0) {
        showGameOver();
        return;
      }
    }
    if (e.button === 2) {
      keys.scan = true;
    } else if (e.button === 0) {
      activateMosaicNetwork();
    }
  });
  canvas.addEventListener("mouseup", e => {
    if (e.button === 2) keys.scan = false;
  });
  canvas.addEventListener("contextmenu", e => e.preventDefault());

  // Touch buttons
  function bindTouch(id, onDown, onUp) {
    const el = document.getElementById(id);
    if (!el) return;
    const start = e => {
      e.preventDefault();
      window.soundFX.unlock();
      el.classList.add("pressed");
      onDown();
    };
    const end = e => {
      e.preventDefault();
      el.classList.remove("pressed");
      onUp();
    };
    el.addEventListener("pointerdown", start);
    el.addEventListener("pointerup", end);
    el.addEventListener("pointercancel", end);
    el.addEventListener("pointerleave", end);
  }

  bindTouch("touch-left", () => { keys.left = true; }, () => { keys.left = false; });
  bindTouch("touch-right", () => { keys.right = true; }, () => { keys.right = false; });
  bindTouch("touch-jump", () => { keys.jumpPressed = true; keys.jump = true; }, () => { keys.jump = false; });

  // Button listeners
  document.getElementById("btn-play").addEventListener("click", () => startGame(0));
  document.getElementById("btn-levels-toggle").addEventListener("click", () => {
    renderLevelGrid();
    showOverlay("levels");
  });
  document.getElementById("btn-levels-back").addEventListener("click", goToMenu);
  document.getElementById("btn-resume").addEventListener("click", togglePause);
  document.getElementById("btn-pause-restart").addEventListener("click", () => {
    loadLevel(levelIndex, true);
    mode = "playing";
    showOverlay(null);
  });
  document.getElementById("btn-pause-menu").addEventListener("click", goToMenu);
  document.getElementById("btn-next-level").addEventListener("click", () => {
    loadLevel(levelIndex + 1, true);
    mode = "playing";
    showOverlay(null);
  });
  document.getElementById("btn-clear-menu").addEventListener("click", goToMenu);
  document.getElementById("btn-retry").addEventListener("click", () => {
    loadLevel(levelIndex, false);
    mode = "playing";
    showOverlay(null);
  });
  document.getElementById("btn-gameover-menu").addEventListener("click", goToMenu);
  document.getElementById("btn-play-again").addEventListener("click", () => startGame(0));
  document.getElementById("btn-victory-menu").addEventListener("click", goToMenu);

  btnMute.addEventListener("click", () => {
    window.soundFX.unlock();
    window.soundFX.toggleMute();
    syncAudioButtons();
  });

  const btnRotatePol = document.getElementById("btn-rotate-pol");
  if (btnRotatePol) {
    btnRotatePol.addEventListener("click", () => {
      window.soundFX.unlock();
      polariscope.usingMouse = false;
      polariscope.angle += Math.PI / 12; // +15 degrees
      if (window.soundFX.rotate) window.soundFX.rotate();
      updateHUD();
    });
  }

  const btnResetAlign = document.getElementById("btn-reset-align");
  if (btnResetAlign) {
    btnResetAlign.addEventListener("click", () => {
      window.soundFX.unlock();
      polariscope.usingMouse = false;
      polariscope.angle = 0;
      if (window.soundFX.rotate) window.soundFX.rotate();
      updateHUD();
    });
  }

  if (btnMenuSound) {
    btnMenuSound.addEventListener("click", () => {
      window.soundFX.unlock();
      window.soundFX.toggleMute();
      syncAudioButtons();
    });
  }

  if (btnMenuMusic) {
    btnMenuMusic.addEventListener("click", () => {
      window.soundFX.toggleMusic();
      syncAudioButtons();
    });
  }

  const TUTORIAL_STEPS = [
    {
      title: "Polariscope Rotation",
      keys: "Mouse · Q / E · ⟳",
      body: "Aim your polariscope lens smoothly with the mouse, press Q / E to rotate manually, or click the HUD ⟳ button to step +15°. Click ⌖ to reset to 0°."
    },
    {
      title: "Optical Alignment",
      keys: "cos²(Δθ) Tuning",
      body: "Each transparent bridge has its own hidden polarization angle. Rotate your lens until the live readout hits >88% and the lens is positioned near the bridge."
    },
    {
      title: "Stress-Line Detection",
      keys: "Hold Shift · Right-Click",
      body: "Hold Shift or Right-Click to project the polarized scan beam. Hidden cyan tension arcs and interference fringes glow brighter as your alignment improves."
    },
    {
      title: "Transparent Bridge Navigation",
      keys: "Scan → Cross · S / ↓ Drop",
      body: "Unverified glass bridges are dashed and non-solid. Lock their stress lines to solidify a gilded safe pathway. Press S or ↓ on a verified bridge to drop through."
    },
    {
      title: "Crumbling Floor Tiles",
      keys: "2.0s Warning Timer",
      body: "Stepping on a cracked wooden scaffold starts an exact 2.0-second countdown bar with flashing warnings and falling dust. Move quickly before it collapses!"
    },
    {
      title: "Drying Lime Plaster Hazards",
      keys: "F · Left-Click",
      body: "Visit glowing Lime Plaster Stations and press F or Left-Click to activate them before time runs out. Active stations link together into a golden mosaic network to the Portal."
    }
  ];
  let tutIndex = 0;

  function renderTutorialStep() {
    const step = TUTORIAL_STEPS[tutIndex];
    const tTitle = document.getElementById("tut-title");
    const tBody = document.getElementById("tut-body");
    const tKeys = document.getElementById("tut-keys");
    const tCounter = document.getElementById("tut-counter");
    const tDots = document.getElementById("tut-step-dots");
    if (tTitle) tTitle.textContent = step.title;
    if (tBody) tBody.textContent = step.body;
    if (tKeys) tKeys.textContent = step.keys;
    if (tCounter) tCounter.textContent = `${tutIndex + 1} / ${TUTORIAL_STEPS.length}`;
    if (tDots) {
      tDots.innerHTML = TUTORIAL_STEPS.map((_, i) =>
        `<span style="width:9px;height:9px;border-radius:50%;background:${i === tutIndex ? "#fbbf24" : "rgba(148,163,184,0.35)"};display:inline-block;"></span>`
      ).join("");
    }
  }

  document.getElementById("btn-instructions").addEventListener("click", () => {
    tutIndex = 0;
    renderTutorialStep();
    showOverlay("instructions");
  });
  document.getElementById("btn-tut-prev").addEventListener("click", () => {
    tutIndex = (tutIndex - 1 + TUTORIAL_STEPS.length) % TUTORIAL_STEPS.length;
    renderTutorialStep();
  });
  document.getElementById("btn-tut-next").addEventListener("click", () => {
    tutIndex = (tutIndex + 1) % TUTORIAL_STEPS.length;
    renderTutorialStep();
  });
  document.getElementById("btn-instructions-back").addEventListener("click", goToMenu);

  document.getElementById("btn-settings").addEventListener("click", () => {
    settingDifficulty.value = settings.difficulty;
    if (settingMusicVol) settingMusicVol.value = Math.round(window.soundFX.musicVolume * 100);
    if (settingSfxVol) settingSfxVol.value = Math.round(window.soundFX.sfxVolume * 100);
    settingShake.checked = settings.shake;
    settingFps.checked = settings.showFps;
    showOverlay("settings");
  });
  if (settingMusicVol) {
    settingMusicVol.addEventListener("input", () => {
      window.soundFX.setMusicVolume(settingMusicVol.value / 100);
    });
  }
  if (settingSfxVol) {
    settingSfxVol.addEventListener("input", () => {
      window.soundFX.setSfxVolume(settingSfxVol.value / 100);
    });
  }
  document.getElementById("btn-settings-back").addEventListener("click", () => {
    settings.difficulty = settingDifficulty.value;
    settings.shake = settingShake.checked;
    settings.showFps = settingFps.checked;
    goToMenu();
  });
  document.getElementById("btn-reset-progress").addEventListener("click", () => {
    saveData = {
      unlocked: 1,
      bestScore: 0,
      levelBest: {},
      levelStars: {},
      completedLevels: [],
      achievements: []
    };
    persistSave();
    renderLevelGrid();
  });

  document.getElementById("btn-exit").addEventListener("click", () => {
    showOverlay("exit");
  });
  document.getElementById("btn-exit-return").addEventListener("click", goToMenu);

  btnRestart.addEventListener("click", () => {
    if (mode === "playing" || mode === "paused") {
      loadLevel(levelIndex, true);
      mode = "playing";
      showOverlay(null);
    }
  });
  btnPause.addEventListener("click", togglePause);

  // Boot
  loadLevel(0, false);
  renderLevelGrid();
  syncAudioButtons();
  requestAnimationFrame(loop);
})();
