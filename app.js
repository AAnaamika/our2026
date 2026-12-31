(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const data = window.MEMORIES;
  const files = window.PHOTO_FILES || {};
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const TAPES = ["#e98a7b", "#8fb996", "#f2a81d", "#8dbcc9"];
  const TILTS = [-2.5, 1.8, -1.2, 2.6, -2, 1.2];

  const filled = (s) => Boolean(s) && !String(s).startsWith("[");

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  /* ---------- Content ---------- */
  const meetings = data.meetings.map((m, i) => {
    const list = files[i + 1] || [];
    const captions = m.captions || [];
    const count = list.length || Math.max(1, captions.length);
    const photos = Array.from({ length: count }, (_, k) => ({ file: list[k], caption: captions[k] || "" }));
    return { ...m, photos };
  });

  function photoNode(photo, eager) {
    const blank = () => el("span", "no-photo", "Photo goes here");
    if (!photo.file) return blank();
    const img = el("img", "photo");
    img.alt = photo.caption || "Our photo";
    img.loading = eager ? "eager" : "lazy";
    img.onerror = () => img.replaceWith(blank());
    img.src = "photos/" + photo.file;
    return img;
  }

  function niceDate(value) {
    const [y, m, d] = (value || "").split("-").map(Number);
    if (!y || !m || !d) return "";
    return new Date(y, m - 1, d).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  }

  function meta(m) {
    const node = el("span", "meta");
    const date = niceDate(m.date);
    if (filled(m.place)) node.append(el("b", "", m.place), date ? " · " : "");
    node.append(date);
    return node;
  }

  /* ---------- Drawn decorations ---------- */
  // Alpona: the white floor painting of Bengali celebrations
  function alpona() {
    const rings = [];
    const ring = (count, shape, offset = 0) => {
      for (let k = 0; k < count; k++) rings.push(`<g transform="rotate(${(360 / count) * k + offset})">${shape}</g>`);
    };
    const line = (d) => `<path pathLength="1" d="${d}"/>`;
    const dot = (y, r) => `<circle class="dot" cy="${-y}" r="${r}"/>`;
    ring(8, line("M0 -12 C-20 -34 -13 -58 0 -70 C13 -58 20 -34 0 -12") + line("M0 -26 V-52"));
    ring(8, dot(62, 3.2), 22.5);
    ring(16, line("M-15 -80 C-24 -104 -10 -120 0 -128 C10 -120 24 -104 15 -80") + dot(100, 3.6));
    ring(16, line("M0 -132 C-7 -150 8 -162 14 -150 C18 -140 5 -138 6 -146"), 11.25);
    ring(12, line("M0 -168 C-34 -186 -30 -224 0 -246 C30 -224 34 -186 0 -168") + line("M0 -184 C-14 -196 -12 -214 0 -226 C12 -214 14 -196 0 -184"));
    ring(12, line("M0 -178 C-10 -200 10 -214 16 -198") + dot(222, 4) + dot(238, 2.6) + dot(250, 1.8), 15);
    ring(48, dot(272, 2.2));
    ring(24, line("M-36 -284 Q0 -322 36 -284") + dot(290, 3));
    return `<svg viewBox="-325 -325 650 650"><circle class="dot" r="6"/><circle pathLength="1" r="76"/><circle pathLength="1" r="166"/><circle pathLength="1" r="262"/>${rings.join("")}</svg>`;
  }

  // Pressed flowers, a different one for each memory
  function flower(kind) {
    const colors = [["#c8485a", "#f2b233"], ["#e59a24", "#8c4a1c"], ["#6f7fb8", "#f3d27a"], ["#b8638f", "#f7dfa5"]][kind % 4];
    const petals = [5, 12, 6, 8][kind % 4];
    const width = [15, 6, 11, 8][kind % 4];
    const head = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">` +
      Array.from({ length: petals }, (_, k) =>
        `<path transform="rotate(${(360 / petals) * k + (k % 2) * 5})" d="M0 0 C${-width} -12 ${-width} -30 0 -${32 + (k % 3) * 3} C${width} -30 ${width} -12 0 0" fill="${colors[0]}" fill-opacity=".72" stroke="${colors[0]}" stroke-width=".8"/>`).join("") +
      `<circle r="7" fill="${colors[1]}"/></g>`;
    const leaf = (x, y, r) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M0 0 C10 -12 26 -12 38 0 C26 9 10 9 0 0 M0 0 H34" fill="#5d7f5b" fill-opacity=".75" stroke="#3f5c40" stroke-width="1"/>`;
    const svg = el("span", "flower");
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = `<svg viewBox="0 0 130 210"><path d="M58 48 C66 100 52 150 70 206 M62 118 C80 104 92 96 98 84" fill="none" stroke="#4c6b4b" stroke-width="2.4" stroke-linecap="round"/>${leaf(61, 150, 200)}${leaf(62, 168, -28)}${leaf(60, 104, 168)}${head(58, 46, 1.15)}${head(100, 78, 0.6)}</svg>`;
    return svg;
  }

  // Uneven torn edge for paper notes
  function tear(node) {
    const points = [];
    for (let x = 0; x <= 100; x += 5) points.push(`${x}% ${(Math.random() * 4).toFixed(1)}px`);
    for (let x = 100; x >= 0; x -= 4) points.push(`${x}% calc(100% - ${(Math.random() * 7).toFixed(1)}px)`);
    node.style.clipPath = `polygon(${points.join(",")})`;
    return node;
  }

  // The red thread that ties one memory to the next
  function drawThread() {
    const svg = $("thread");
    const box = svg.getBoundingClientRect();
    if (!box.width) return;
    const points = [...document.querySelectorAll(".pile")].map((pile) => {
      const r = pile.getBoundingClientRect();
      return [r.left + r.width / 2 - box.left, r.top + r.height / 2 - box.top];
    });
    let d = "";
    points.forEach(([x, y], i) => {
      if (!i) { d = `M${x} ${y}`; return; }
      const [px, py] = points[i - 1];
      const sway = (i % 2 ? 1 : -1) * Math.min(box.width * 0.45, 210);
      const gap = y - py;
      d += ` C${px + sway} ${py + gap * 0.5} ${x - sway} ${y - gap * 0.35} ${x} ${y}`;
    });
    svg.innerHTML = `<path d="${d}"/>`;
  }

  document.title = data.title;
  $("coverTitle").textContent = $("introTitle").textContent = data.title;
  $("coverSubtitle").textContent = data.subtitle;
  $("coverNames").textContent = data.names;

  $("coverArt").innerHTML = $("numbersArt").innerHTML = alpona();

  meetings.forEach((m, i) => {
    const item = el("li", "stack");
    item.dataset.wash = i % 7;
    const button = el("button", "stack-btn");
    button.type = "button";
    const pile = el("span", "pile");
    pile.style.setProperty("--tilt", TILTS[i % TILTS.length] + "deg");
    const card = el("span", "polaroid tape");
    card.style.setProperty("--tape", TAPES[i % TAPES.length]);
    const title = el("h3", "", m.title);
    card.append(photoNode(m.photos[0]), title, meta(m));
    pile.append(card);
    const stamp = el("span", "stamp", "♥");
    stamp.setAttribute("aria-hidden", "true");
    button.append(flower(i), pile, tear(el("span", "sticky", m.hint)), stamp);
    button.addEventListener("click", () => {
      history.pushState({ m: i }, "");
      render();
    });
    item.append(button);
    $("stacks").append(item);
  });

  const photoCount = meetings.reduce((n, m) => n + m.photos.filter((p) => p.file).length, 0);
  [
    ...(photoCount ? [{ value: photoCount, label: "photos in this book" }] : []),
    ...(data.numbers || []).filter((n) => filled(n.value)),
  ].forEach((n, i) => {
    const box = el("div");
    box.style.setProperty("--tape", TAPES[i % TAPES.length]);
    box.append(el("dt", "", n.label), el("dd", "", n.value));
    $("numbers").append(box);
  });

  drawThread();
  new ResizeObserver(drawThread).observe($("stacks"));

  function buildLetter() {
    const box = $("letter");
    if (box.childElementCount) return;
    box.append(el("p", "", data.letter.greeting));
    data.letter.paragraphs.forEach((p) => box.append(el("p", "", p)));
    box.append(el("p", "sign", data.letter.signature));
    if (data.wishes && data.wishes.length) {
      const list = el("ul");
      data.wishes.forEach((w) => list.append(el("li", "", w)));
      box.append(el("h3", "", "Next in 2027"), list);
    }
  }

  /* ---------- Opening meetings and photos (phone Back button works too) ---------- */
  let shownMeeting = null;
  let shownPhoto = null;
  let bookOpen = false;
  history.replaceState({}, "");

  function render() {
    const state = history.state || {};
    const m = state.m ?? null;
    const p = state.p ?? null;

    if (m !== shownMeeting) {
      $("meeting").hidden = m === null;
      if (m !== null) {
        drawMeeting(m);
        $("meeting").scrollTop = 0;
        $("meeting").focus({ preventScroll: true });
      }
    }
    if (p !== shownPhoto || m !== shownMeeting) {
      $("viewer").hidden = p === null;
      if (p !== null) {
        const photos = meetings[m].photos;
        $("viewerPhoto").replaceChildren(photoNode(photos[p], true));
        $("viewerCaption").textContent = photos[p].caption;
        $("prevPhoto").disabled = p === 0;
        $("nextPhoto").disabled = p === photos.length - 1;
        if (shownPhoto === null) $("viewer").focus({ preventScroll: true });
      }
    }
    const previousMeeting = shownMeeting;
    const previousPhoto = shownPhoto;
    shownMeeting = m;
    shownPhoto = p;
    refreshLocks();
    if (m === null && previousMeeting !== null) {
      document.querySelectorAll(".stack-btn")[previousMeeting].focus();
    } else if (p === null && previousPhoto !== null && m !== null) {
      reelGo(previousPhoto, true);
      document.querySelectorAll(".reel .polaroid")[previousPhoto].focus({ preventScroll: true });
    }
  }

  function refreshLocks() {
    const finale = !$("finale").hidden;
    $("cover").inert = finale || bookOpen;
    $("book").inert = !bookOpen || shownMeeting !== null || finale;
    $("meeting").inert = shownPhoto !== null || finale;
    $("viewer").inert = finale;
    document.body.classList.toggle("locked", !bookOpen || shownMeeting !== null || finale);
  }

  function drawMeeting(i) {
    const m = meetings[i];
    const header = el("header");
    const title = el("h2", "", m.title);
    title.id = "meetingTitle";
    header.append(meta(m), title, tear(el("p", "sticky", m.hint)));
    $("meeting").dataset.wash = i % 7;
    const reel = el("div", "reel");
    const thumbs = el("div", "thumbs");
    m.photos.forEach((photo, k) => {
      const card = el("button", "polaroid tape");
      card.type = "button";
      card.style.setProperty("--tilt", TILTS[(i + k) % TILTS.length] + "deg");
      card.style.setProperty("--tape", TAPES[(i + k) % TAPES.length]);
      card.style.setProperty("--delay", Math.min(k * 0.09, 0.9) + "s");
      card.append(photoNode(photo, true), el("span", "caption", photo.caption));
      card.addEventListener("click", () => {
        if (dragged) return;
        if (k !== reelAt) return reelGo(k);
        history.pushState({ m: i, p: k }, "");
        render();
      });
      reel.append(card);
      const thumb = el("button", "thumb");
      thumb.type = "button";
      thumb.setAttribute("aria-label", `Photo ${k + 1}`);
      thumb.append(photoNode(photo, true));
      thumb.addEventListener("click", () => reelGo(k));
      thumbs.append(thumb);
    });
    thumbs.hidden = m.photos.length < 2;
    $("meetingBody").replaceChildren(flower(i), header, reel, thumbs);
    reel.addEventListener("scroll", markReel, { passive: true });
    dragWithMouse(reel);
    reelAt = -1;
    reelGo(0, true);
    markReel();
    // Pictures change the card widths as they load, so keep the current one centred
    reel.querySelectorAll("img").forEach((img) => img.addEventListener("load", () => {
      if (!dragged && reel.isConnected && reelAt === 0) reelGo(0, true);
    }));
    $("nextMeeting").hidden = i === meetings.length - 1;
    document.querySelectorAll(".stack")[i].classList.add("seen");
  }

  /* The swipeable row of pictures inside a memory */
  let reelAt = 0;
  let dragged = false;
  const reelCards = () => [...document.querySelectorAll(".reel .polaroid")];

  function markReel() {
    const reel = document.querySelector(".reel");
    if (!reel) return;
    const middle = reel.scrollLeft + reel.clientWidth / 2;
    const cards = reelCards();
    const distance = (c) => Math.abs(c.offsetLeft + c.offsetWidth / 2 - middle);
    const at = cards.reduce((best, c, k) => (distance(c) < distance(cards[best]) ? k : best), 0);
    if (at === reelAt) return;
    reelAt = at;
    cards.forEach((c, k) => c.classList.toggle("current", k === at));
    document.querySelectorAll(".thumb").forEach((t, k) => t.setAttribute("aria-current", String(k === at)));
  }

  function reelGo(k, instantly) {
    const card = reelCards()[k];
    if (!card) return;
    const reel = card.parentElement;
    reel.scrollTo({
      left: card.offsetLeft + card.offsetWidth / 2 - reel.clientWidth / 2,
      behavior: instantly || reduced ? "instant" : "smooth",
    });
  }

  // Touch swiping is native; this gives a laptop mouse the same gesture
  function dragWithMouse(reel) {
    let start = null;
    reel.addEventListener("dragstart", (e) => e.preventDefault());
    reel.addEventListener("pointerdown", (e) => {
      dragged = false;
      if (e.pointerType === "mouse" && e.button === 0) start = { x: e.clientX, left: reel.scrollLeft, at: reelAt };
    });
    reel.addEventListener("pointermove", (e) => {
      if (!start) return;
      if (!e.buttons) { start = null; reel.classList.remove("dragging"); return; }
      const dx = e.clientX - start.x;
      if (Math.abs(dx) > 6) {
        dragged = true;
        reel.classList.add("dragging");
        reel.scrollLeft = start.left - dx;
      }
    });
    const end = (e) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const from = start.at;
      start = null;
      if (!dragged) return;
      const goal = Math.abs(dx) > 40 && reelAt === from ? from - Math.sign(dx) : reelAt;
      reelGo(Math.max(0, Math.min(goal, reelCards().length - 1)));
      setTimeout(() => reel.classList.remove("dragging"), 450);
    };
    reel.addEventListener("pointerup", end);
    reel.addEventListener("pointerleave", end);
  }

  function movePhoto(step) {
    if (shownPhoto === null) return reelGo(reelAt + step);
    const next = shownPhoto + step;
    if (next < 0 || next >= meetings[shownMeeting].photos.length) return;
    history.replaceState({ m: shownMeeting, p: next }, "");
    render();
  }

  addEventListener("popstate", render);
  $("closeMeeting").addEventListener("click", () => history.back());
  $("closeViewer").addEventListener("click", () => history.back());
  $("prevPhoto").addEventListener("click", () => movePhoto(-1));
  $("nextPhoto").addEventListener("click", () => movePhoto(1));
  $("nextMeeting").addEventListener("click", () => {
    history.replaceState({ m: shownMeeting + 1 }, "");
    render();
  });
  addEventListener("keydown", (e) => {
    if (!$("finale").hidden || shownMeeting === null) return;
    if (e.key === "Escape") history.back();
    if (e.key === "ArrowRight") movePhoto(1);
    if (e.key === "ArrowLeft") movePhoto(-1);
  });
  let touch = null;
  $("viewer").addEventListener("touchstart", (e) => {
    touch = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
  }, { passive: true });
  $("viewer").addEventListener("touchend", (e) => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x;
    const dy = e.changedTouches[0].clientY - touch.y;
    touch = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) movePhoto(dx < 0 ? 1 : -1);
  });

  /* ---------- Sound: an original music-box tune, all made in code ---------- */
  let audio = null;
  let master, music, noise;
  let muted = false;
  let step = 0;
  let nextNote = 0;
  const BEAT = 0.42;
  // [midi note, beats]; 0 is a rest
  const TUNE = [
    [79, 1], [83, 1], [86, 1], [84, 2], [81, 1], [83, 1], [79, 1], [76, 1], [74, 3],
    [76, 1], [79, 1], [81, 1], [83, 2], [86, 1], [84, 1], [83, 1], [81, 1], [81, 2], [0, 1],
    [79, 1], [83, 1], [86, 1], [88, 2], [86, 1], [84, 1], [83, 1], [79, 1], [76, 3],
    [81, 1], [84, 1], [83, 1], [81, 2], [78, 1], [79, 3], [0, 3],
  ];
  const BASS = [55, 57, 52, 50, 48, 55, 57, 50, 55, 60, 52, 48, 57, 50, 55, 55];

  function tone(midi, at, length, volume, out) {
    const f = 440 * 2 ** ((midi - 69) / 12);
    [[1, 1], [3.01, 0.18]].forEach(([ratio, level]) => {
      const osc = audio.createOscillator();
      const gain = audio.createGain();
      osc.frequency.value = f * ratio;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(volume * level, at + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + length / ratio ** 0.5);
      osc.connect(gain).connect(out);
      osc.start(at);
      osc.stop(at + length + 0.05);
    });
  }

  function startSound() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (audio || !Ctx) return;
    audio = new Ctx();
    audio.resume();
    master = audio.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(audio.destination);
    music = audio.createGain();
    music.gain.value = 0.5;
    music.connect(master);
    noise = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    nextNote = audio.currentTime + 0.6;
    let beats = 0;
    setInterval(() => {
      if (audio.state !== "running") return;
      if (nextNote < audio.currentTime) nextNote = audio.currentTime + 0.1;
      while (nextNote < audio.currentTime + 0.6) {
        const [midi, length] = TUNE[step];
        if (step === 0) beats = 0;
        if (midi) tone(midi, nextNote, 1.8, 0.16, music);
        for (let b = 0; b < length; b++) {
          const at = nextNote + b * BEAT;
          const root = BASS[Math.floor((beats + b) / 3) % BASS.length];
          tone(root + [0, 7, 12][(beats + b) % 3], at, 1.4, 0.07, music);
        }
        beats += length;
        nextNote += length * BEAT;
        step = (step + 1) % TUNE.length;
      }
    }, 150);
  }

  function boom() {
    if (!audio || audio.state !== "running" || muted) return;
    const t = audio.currentTime;
    const src = audio.createBufferSource();
    const filter = audio.createBiquadFilter();
    const gain = audio.createGain();
    src.buffer = noise;
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, t);
    filter.frequency.exponentialRampToValueAtTime(90, t + 0.7);
    gain.gain.setValueAtTime(0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
    src.connect(filter).connect(gain).connect(master);
    src.start(t);
    src.stop(t + 1);
  }

  function chimes() {
    if (!audio || audio.state !== "running") return;
    [67, 71, 74, 79, 83, 86, 91].forEach((n, i) => tone(n, audio.currentTime + i * 0.13, 2.8, 0.2, master));
  }

  const wake = () => {
    if (audio && audio.state !== "running" && !document.hidden) audio.resume().catch(() => {});
  };
  addEventListener("pointerdown", wake);
  document.addEventListener("visibilitychange", wake);
  $("mute").addEventListener("click", () => {
    muted = !muted;
    if (master) master.gain.value = muted ? 0 : 1;
    $("mute").textContent = muted ? "Music off" : "Music on";
    $("mute").setAttribute("aria-pressed", String(muted));
  });

  /* ---------- Fireworks and paper hearts ---------- */
  const canvas = $("sky");
  const ctx = canvas.getContext("2d");
  const COLORS = ["#ffb52e", "#ff5d6c", "#fff1c9", "#7fd6c2", "#8db7ff", "#ff9bd0"];
  let W = 0, H = 0, frame = 0, rockets = [], sparks = [], hearts = [];
  let lastTime = 0, sinceRocket = 0, showTime = 0;
  const pick = (list) => list[Math.floor(Math.random() * list.length)];

  function resize() {
    const ratio = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth;
    H = innerHeight;
    canvas.width = W * ratio;
    canvas.height = H * ratio;
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }
  addEventListener("resize", () => { if (!$("finale").hidden) resize(); });

  function burst(x, y) {
    const count = W < 700 ? 60 : 110;
    const color = pick(COLORS);
    const second = pick(COLORS);
    const power = Math.min(W, H) * (0.3 + Math.random() * 0.2);
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = power * (0.35 + Math.random() * 0.65);
      sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: 1, fade: 0.45 + Math.random() * 0.35, color: i % 3 ? color : second });
    }
    boom();
  }

  function heartShape(h) {
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(Math.sin(h.turn) * 0.6);
    ctx.scale(h.size * Math.cos(h.turn * 1.3), h.size);
    ctx.fillStyle = h.color;
    ctx.beginPath();
    ctx.moveTo(0, 0.9);
    ctx.bezierCurveTo(-1.5, -0.2, -0.8, -1.1, 0, -0.4);
    ctx.bezierCurveTo(0.8, -1.1, 1.5, -0.2, 0, 0.9);
    ctx.fill();
    ctx.restore();
  }

  function animate(now) {
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    showTime += dt;
    sinceRocket += dt;
    // Bright trails: fade the previous frame instead of clearing it
    ctx.globalAlpha = 1;
    ctx.fillStyle = "rgba(16,21,47,.22)";
    ctx.fillRect(0, 0, W, H);

    if (sinceRocket > (showTime < 15 ? 0.38 : 1.1)) {
      sinceRocket = 0;
      const top = H * (0.12 + Math.random() * 0.4);
      rockets.push({ x: W * (0.1 + Math.random() * 0.8), y: H, top, speed: H * 1.1, color: pick(COLORS) });
    }
    rockets = rockets.filter((r) => {
      r.y -= r.speed * dt;
      ctx.fillStyle = r.color;
      ctx.fillRect(r.x - 1.5, r.y, 3, 12);
      if (r.y > r.top) return true;
      burst(r.x, r.y);
      return false;
    });
    sparks = sparks.filter((s) => {
      const drag = Math.exp(-1.7 * dt);
      s.vx *= drag;
      s.vy = s.vy * drag + H * 0.16 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= s.fade * dt;
      if (s.life <= 0) return false;
      ctx.globalAlpha = s.life;
      ctx.fillStyle = s.color;
      ctx.fillRect(s.x - 1.5, s.y - 1.5, 3, 3);
      return true;
    });
    ctx.globalAlpha = 1;
    hearts.forEach((h) => {
      h.y += h.speed * dt;
      h.turn += dt * 2;
      if (h.y > H + 30) { h.y = -30; h.x = Math.random() * W; }
      heartShape(h);
    });
    frame = requestAnimationFrame(animate);
  }

  function startFireworks(force) {
    stopFireworks();
    resize();
    if (reduced && !force) return;
    showTime = 0;
    sinceRocket = 1;
    hearts = Array.from({ length: W < 700 ? 14 : 26 }, () => ({
      x: Math.random() * W, y: -Math.random() * H, size: 8 + Math.random() * 8,
      speed: 50 + Math.random() * 60, turn: Math.random() * 6, color: pick(["#ff5d6c", "#ff9bd0", "#ffe3d8"]),
    }));
    for (let i = 0; i < 3; i++) burst(W * (0.2 + i * 0.3), H * (0.2 + Math.random() * 0.25));
    lastTime = performance.now();
    frame = requestAnimationFrame(animate);
  }

  function stopFireworks() {
    cancelAnimationFrame(frame);
    rockets = [];
    sparks = [];
    hearts = [];
    ctx.clearRect(0, 0, W, H);
  }

  /* ---------- Countdown ---------- */
  const MIDNIGHT = Date.parse("2027-01-01T00:00:00+06:00"); // Bangladesh
  const testSeconds = Number(new URLSearchParams(location.search).get("test")) || 0;
  let target = testSeconds ? Infinity : MIDNIGHT; // a test starts when the cover is opened
  const loadedLate = Date.now() >= target;
  let isNewYear = false;
  let lastNumber = null;

  function showFinale() {
    if (!$("finale").hidden) return;
    $("finale").hidden = false;
    refreshLocks();
    $("finale").focus({ preventScroll: true });
  }

  function unlock() {
    isNewYear = true;
    $("tagLabel").textContent = "Happy";
    $("tagTime").textContent = "2027 ♥";
    $("envelopeNote").textContent = "It is time. Tap to open.";
    $("replay").hidden = false;
  }

  function blast(force) {
    showFinale();
    $("bigNumber").hidden = true;
    $("greeting").hidden = false;
    startFireworks(force);
    chimes();
  }

  function tick() {
    if (isNewYear) return;
    const left = target - Date.now();
    if (left <= 0) {
      unlock();
      if (!loadedLate) blast(false);
      return;
    }
    if (left === Infinity) {
      $("tagTime").textContent = "test";
      return;
    }
    const total = Math.ceil(left / 1000);
    const two = (n) => String(n).padStart(2, "0");
    $("tagTime").textContent = `${two(Math.floor(total / 3600))}:${two(Math.floor(total / 60) % 60)}:${two(total % 60)}`;
    if (total <= 10 && total !== lastNumber) {
      lastNumber = total;
      showFinale();
      const big = $("bigNumber");
      big.textContent = total;
      big.classList.remove("beat");
      void big.offsetWidth; // restart the animation
      big.classList.add("beat");
      if (audio && audio.state === "running") tone(total > 3 ? 67 : 74, audio.currentTime, 0.6, 0.25, master);
    }
  }

  function openBook() {
    if (bookOpen) return;
    bookOpen = true;
    if (testSeconds) target = Date.now() + testSeconds * 1000;
    startSound();
    $("mute").hidden = false;
    $("cover").classList.add("opened");
    setTimeout(() => { $("cover").hidden = true; }, reduced ? 0 : 1050);
    refreshLocks();
    tick();
  }

  function openLetter() {
    buildLetter();
    $("envelope").hidden = true;
    $("envelopeNote").hidden = true;
    $("letter").hidden = false;
    $("letter").focus({ preventScroll: true });
    $("letter").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }

  $("open").addEventListener("click", openBook);
  $("envelope").addEventListener("click", () => {
    if (isNewYear) return openLetter();
    const env = $("envelope");
    env.classList.remove("shake");
    void env.offsetWidth;
    env.classList.add("shake");
    $("envelopeNote").textContent = "Not yet! Wait for 12:00. একটু ধৈর্য ধরো!";
  });
  $("toLetter").addEventListener("click", () => {
    $("finale").hidden = true;
    stopFireworks();
    history.replaceState({}, "");
    render();
    openBook();
    refreshLocks();
    openLetter();
  });
  $("replay").addEventListener("click", () => blast(true));

  tick();
  setInterval(tick, 100);
  document.addEventListener("visibilitychange", tick);
})();
