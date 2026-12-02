/**
 * ========================================================
 * 💌 LOVE CONFESSION - INTERACTIVE TYPEWRITER & SOUND ENGINE
 * ========================================================
 */

(function () {
  'use strict';

  const cfg = window.LOVE_CONFIG || {
    recipientName: "My Dearest",
    envelopeText: "A Special Letter For You",
    dateText: "November 29, 2026",
    salutation: "To the one who lights up my world,",
    letterParagraphs: [
      "I have tried so many times to find the right words to say this to you.",
      "Every time I see your smile, my entire day brightens.",
      "With you, the simplest moments become my favorite memories.",
      "Will you give me a chance to hold your hand and cherish you?"
    ],
    signoff: "Forever yours,",
    senderName: "[Your Name]",
    question: "Will you give me a chance to love you?",
    yesButtonText: "Yes, with all my heart ❤️",
    noButtonText: "No",
    noButtonReactions: ["Are you sure? 🥺", "Think again! 😉", "Don't break my heart! 💔"],
    celebrationTitle: "You made me the happiest person alive! 💖✨",
    celebrationMessage: "Thank you for saying yes. This is the start of our beautiful journey.",
    typingSpeed: 42,
    punctuationPause: 400,
    sentencePause: 750,
    paragraphPause: 1100,
    enableSoundEffects: true,
    enableSignals: true,
    ntfyTopic: ""
  };

  // DOM Elements
  const sealScreen = document.getElementById('seal-screen');
  const letterScreen = document.getElementById('letter-screen');
  const finaleScreen = document.getElementById('finale-screen');

  const openEnvelopeBtn = document.getElementById('open-envelope-btn');
  const envelopeToText = document.getElementById('envelope-to-text');
  const letterDate = document.getElementById('letter-date');
  const letterSalutation = document.getElementById('letter-salutation');
  const typewriterContent = document.getElementById('typewriter-content');
  const typewriterCursor = document.getElementById('typewriter-cursor');
  const letterFooter = document.getElementById('letter-footer');
  const letterSignoff = document.getElementById('letter-signoff');
  const letterSender = document.getElementById('letter-sender');

  const choiceBox = document.getElementById('choice-box');
  const confessionQuestion = document.getElementById('confession-question');
  const yesBtn = document.getElementById('yes-btn');
  const noBtn = document.getElementById('no-btn');

  const finaleTitle = document.getElementById('finale-title');
  const finaleMessage = document.getElementById('finale-message');
  const replayBtn = document.getElementById('replay-btn');

  const toggleSoundBtn = document.getElementById('toggle-sound-btn');
  const soundStatus = document.getElementById('sound-status');
  const bgmPlayer = document.getElementById('bgm-player');
  const canvas = document.getElementById('ambient-canvas');
  const ctx = canvas.getContext('2d');

  let isAudioActive = true;
  let audioCtx = null;
  let synthMusicInterval = null;
  let isTyping = false;
  let noReactionIndex = 0;
  let yesScale = 1.0;
  let hasOpenedEnvelope = false;
  let lastNoSignalAt = 0;

  /**
   * Sends a non-blocking push notification via ntfy.sh when she interacts.
   * Headers stay ASCII-only because Fetch forbids non-Latin1 header values.
   */
  function sendSignal(title, message, options = {}) {
    if (!cfg.enableSignals || !cfg.ntfyTopic) return;
    const topic = String(cfg.ntfyTopic).trim();
    if (!topic) return;

    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    const headers = {
      'Title': title,
      'Priority': options.priority || 'default'
    };
    if (options.tags) {
      headers['Tags'] = options.tags;
    }

    fetch(`https://ntfy.sh/${encodeURIComponent(topic)}`, {
      method: 'POST',
      headers,
      body: `${message} (${time})`,
      keepalive: true
    }).catch(() => {});
  }

  // Initialize Config Texts
  if (envelopeToText) envelopeToText.textContent = cfg.envelopeText || cfg.recipientName;
  if (letterDate) letterDate.textContent = cfg.dateText || new Date().toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
  if (letterSalutation) letterSalutation.textContent = cfg.salutation;
  if (letterSignoff) letterSignoff.textContent = cfg.signoff;
  if (letterSender) letterSender.textContent = cfg.senderName;
  if (confessionQuestion) confessionQuestion.textContent = cfg.question;
  if (yesBtn) yesBtn.textContent = cfg.yesButtonText;
  if (noBtn) noBtn.textContent = cfg.noButtonText;
  if (finaleTitle) finaleTitle.textContent = cfg.celebrationTitle;
  if (finaleMessage) finaleMessage.textContent = cfg.celebrationMessage;

  /* ========================================================
     AUDIO SYNTHESIS (Typewriter clicks & Soft Piano Chords)
     ======================================================== */
  function getAudioContext() {
    if (!audioCtx) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (AudioContext) {
        audioCtx = new AudioContext();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  }

  // Soft mechanical typewriter key click
  function playKeyClick() {
    if (!isAudioActive || !cfg.enableSoundEffects) return;
    try {
      const actx = getAudioContext();
      if (!actx) return;

      const osc = actx.createOscillator();
      const gain = actx.createGain();
      const filter = actx.createBiquadFilter();

      // Subtle noise/snap blend
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(800 + Math.random() * 450, actx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(120, actx.currentTime + 0.035);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1800, actx.currentTime);

      gain.gain.setValueAtTime(0.06, actx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + 0.04);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(actx.destination);

      osc.start();
      osc.stop(actx.currentTime + 0.045);
    } catch (e) {}
  }

  // Romantic ambient chime progression (plays gently in background if no mp3 provided)
  const romanticChords = [
    [261.63, 329.63, 392.00, 523.25], // C major
    [220.00, 261.63, 329.63, 440.00], // A minor
    [174.61, 220.00, 261.63, 349.23], // F major
    [196.00, 246.94, 293.66, 392.00]  // G major
  ];
  let currentChordIdx = 0;
  let currentNoteIdx = 0;

  function playAmbientMusicNote() {
    if (!isAudioActive) return;
    try {
      const actx = getAudioContext();
      if (!actx) return;

      const chord = romanticChords[currentChordIdx];
      const freq = chord[currentNoteIdx];
      currentNoteIdx = (currentNoteIdx + 1) % chord.length;
      if (currentNoteIdx === 0) {
        currentChordIdx = (currentChordIdx + 1) % romanticChords.length;
      }

      const osc = actx.createOscillator();
      const gain = actx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, actx.currentTime);

      const now = actx.currentTime;
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.025, now + 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);

      osc.connect(gain);
      gain.connect(actx.destination);

      osc.start(now);
      osc.stop(now + 2.3);
    } catch (e) {}
  }

  function startBackgroundMusic() {
    // Attempt to play external mp3 file if present
    if (bgmPlayer) {
      bgmPlayer.volume = 0.35;
      bgmPlayer.play().catch(() => {
        // Fall back to synthesizer if audio file cannot be loaded or played
        if (!synthMusicInterval) {
          synthMusicInterval = setInterval(playAmbientMusicNote, 600);
        }
      });
    } else if (!synthMusicInterval) {
      synthMusicInterval = setInterval(playAmbientMusicNote, 600);
    }
  }

  function stopBackgroundMusic() {
    if (bgmPlayer) bgmPlayer.pause();
    if (synthMusicInterval) {
      clearInterval(synthMusicInterval);
      synthMusicInterval = null;
    }
  }

  toggleSoundBtn.addEventListener('click', () => {
    isAudioActive = !isAudioActive;
    if (isAudioActive) {
      soundStatus.textContent = 'Sound ON';
      getAudioContext();
      startBackgroundMusic();
    } else {
      soundStatus.textContent = 'Sound OFF';
      stopBackgroundMusic();
    }
  });

  /* ========================================================
     SCREEN NAVIGATION & ENVELOPE OPENING
     ======================================================== */
  openEnvelopeBtn.addEventListener('click', () => {
    getAudioContext();
    startBackgroundMusic();

    if (!hasOpenedEnvelope) {
      hasOpenedEnvelope = true;
      sendSignal('Love Letter Opened', 'She tapped the heart seal and opened your letter!', {
        tags: 'love_letter',
        priority: 'default'
      });
    }

    sealScreen.classList.remove('active');
    sealScreen.classList.add('hidden');

    setTimeout(() => {
      letterScreen.classList.remove('hidden');
      letterScreen.classList.add('active');
      startTypewriterAnimation();
    }, 450);
  });

  /* ========================================================
     THE LIVE TYPEWRITER ENGINE
     ======================================================== */
  async function startTypewriterAnimation() {
    if (isTyping) return;
    isTyping = true;
    typewriterContent.innerHTML = '';
    letterFooter.classList.remove('visible');
    choiceBox.classList.remove('visible');
    typewriterCursor.style.display = 'inline-block';

    const paragraphs = cfg.letterParagraphs || [];

    for (let pIdx = 0; pIdx < paragraphs.length; pIdx++) {
      const paragraphText = paragraphs[pIdx];
      const pElem = document.createElement('p');
      typewriterContent.appendChild(pElem);

      for (let cIdx = 0; cIdx < paragraphText.length; cIdx++) {
        const char = paragraphText[cIdx];
        pElem.textContent += char;

        if (char !== ' ') {
          playKeyClick();
        }

        // Natural typing pause calculation
        let delay = cfg.typingSpeed + Math.floor(Math.random() * 20);
        if (char === ',' || char === ';') {
          delay = cfg.punctuationPause;
        } else if (char === '.' || char === '!' || char === '?') {
          delay = cfg.sentencePause;
        }

        await new Promise((resolve) => setTimeout(resolve, delay));
      }

      // Pause before starting the next paragraph
      if (pIdx < paragraphs.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, cfg.paragraphPause));
      }
    }

    // Finished typing letter body
    isTyping = false;
    typewriterCursor.style.display = 'none';

    // Reveal signoff & sender
    setTimeout(() => {
      letterFooter.classList.add('visible');
    }, 400);

    // Reveal the confession question and buttons
    setTimeout(() => {
      choiceBox.classList.add('visible');
      createFloatingHeartsBurst(choiceBox);
    }, 1200);
  }

  /* ========================================================
     INTERACTIVE "NO" BUTTON (Playful dodging & quotes)
     ======================================================== */
  function dodgeNoButton() {
    const reactions = cfg.noButtonReactions || ["Are you sure? 🥺"];
    const reactionText = reactions[noReactionIndex % reactions.length];
    noBtn.textContent = reactionText;
    noReactionIndex++;

    const now = Date.now();
    if (now - lastNoSignalAt > 1500) {
      lastNoSignalAt = now;
      sendSignal('She Tried No', `She tapped/hovered "No" (#${noReactionIndex}): "${reactionText}"`, {
        tags: 'pleading_face',
        priority: 'default'
      });
    }

    // Random slight tilt and shift
    const xOffset = (Math.random() - 0.5) * 80;
    const yOffset = (Math.random() - 0.5) * 40;
    const rotation = (Math.random() - 0.5) * 16;
    noBtn.style.transform = `translate(${xOffset}px, ${yOffset}px) rotate(${rotation}deg)`;

    // Yes button subtly grows to invite her choice
    yesScale = Math.min(yesScale + 0.08, 1.35);
    yesBtn.style.transform = `scale(${yesScale})`;
  }

  noBtn.addEventListener('mouseenter', dodgeNoButton);
  noBtn.addEventListener('touchstart', (e) => {
    e.preventDefault();
    dodgeNoButton();
  });
  noBtn.addEventListener('click', (e) => {
    e.preventDefault();
    dodgeNoButton();
  });

  /* ========================================================
     "YES" BUTTON FINALE CELEBRATION
     ======================================================== */
  yesBtn.addEventListener('click', () => {
    sendSignal('SHE SAID YES!', 'She tapped the YES button on your letter!', {
      tags: 'heart,tada',
      priority: 'high'
    });
    triggerCelebrationFireworks();

    letterScreen.classList.remove('active');
    letterScreen.classList.add('hidden');

    setTimeout(() => {
      finaleScreen.classList.remove('hidden');
      finaleScreen.classList.add('active');
    }, 500);
  });

  replayBtn.addEventListener('click', () => {
    finaleScreen.classList.remove('active');
    finaleScreen.classList.add('hidden');
    yesScale = 1.0;
    yesBtn.style.transform = 'scale(1)';
    noBtn.style.transform = 'none';
    noBtn.textContent = cfg.noButtonText;

    setTimeout(() => {
      letterScreen.classList.remove('hidden');
      letterScreen.classList.add('active');
      startTypewriterAnimation();
    }, 400);
  });

  /* ========================================================
     AMBIENT PARTICLES & FIREWORKS CANVAS
     ======================================================== */
  let width, height;
  function resizeCanvas() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  const stars = [];
  const fireflies = [];
  const celebrationParticles = [];

  // Initialize background starfield
  for (let i = 0; i < 90; i++) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 1.8 + 0.4,
      alpha: Math.random(),
      speed: Math.random() * 0.02 + 0.005
    });
  }

  // Initialize floating fireflies
  for (let i = 0; i < 24; i++) {
    fireflies.push({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.7,
      vy: (Math.random() - 0.5) * 0.7,
      size: Math.random() * 2.5 + 1.2,
      pulse: Math.random() * Math.PI * 2
    });
  }

  function createFloatingHeartsBurst(anchorElem) {
    const rect = anchorElem.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    for (let i = 0; i < 28; i++) {
      celebrationParticles.push({
        x: cx,
        y: cy,
        vx: (Math.random() - 0.5) * 5,
        vy: (Math.random() - 0.5) * 5 - 2,
        size: Math.random() * 14 + 10,
        alpha: 1,
        color: ['#ff4d6d', '#ff758f', '#e5b972', '#ffccd5'][Math.floor(Math.random() * 4)],
        type: 'heart'
      });
    }
  }

  function triggerCelebrationFireworks() {
    for (let burst = 0; burst < 5; burst++) {
      setTimeout(() => {
        const bx = Math.random() * width;
        const by = Math.random() * (height * 0.6) + height * 0.1;
        for (let i = 0; i < 45; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = Math.random() * 6 + 2;
          celebrationParticles.push({
            x: bx,
            y: by,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: Math.random() * 12 + 8,
            alpha: 1,
            color: ['#ff4d6d', '#ffb703', '#e5b972', '#ffffff', '#ff758f'][Math.floor(Math.random() * 5)],
            type: Math.random() > 0.4 ? 'heart' : 'spark'
          });
        }
      }, burst * 250);
    }
  }

  function drawHeart(ctx, x, y, size, color, alpha) {
    ctx.save();
    ctx.translate(x, y);
    ctx.globalAlpha = Math.max(0, alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    const s = size / 16;
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-4 * s, -7 * s, -14 * s, -2 * s, -14 * s, 4 * s);
    ctx.bezierCurveTo(-14 * s, 10 * s, -6 * s, 16 * s, 0, 20 * s);
    ctx.bezierCurveTo(6 * s, 16 * s, 14 * s, 10 * s, 14 * s, 4 * s);
    ctx.bezierCurveTo(14 * s, -2 * s, 4 * s, -7 * s, 0, 0);
    ctx.fill();
    ctx.restore();
  }

  function renderAmbient() {
    ctx.clearRect(0, 0, width, height);

    // Stars
    for (let s of stars) {
      s.alpha += s.speed;
      const a = (Math.sin(s.alpha) + 1) / 2;
      ctx.fillStyle = `rgba(255, 255, 255, ${a * 0.75})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }

    // Fireflies
    for (let f of fireflies) {
      f.x += f.vx;
      f.y += f.vy;
      f.pulse += 0.04;

      if (f.x < 0) f.x = width;
      if (f.x > width) f.x = 0;
      if (f.y < 0) f.y = height;
      if (f.y > height) f.y = 0;

      const glow = (Math.sin(f.pulse) + 1) / 2;
      const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.size * 3.5);
      grad.addColorStop(0, `rgba(229, 185, 114, ${glow * 0.85})`);
      grad.addColorStop(1, 'rgba(229, 185, 114, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(f.x, f.y, f.size * 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Celebration particles & hearts
    for (let i = celebrationParticles.length - 1; i >= 0; i--) {
      const p = celebrationParticles[i];
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.08; // gravity
      p.alpha -= 0.012;

      if (p.type === 'heart') {
        drawHeart(ctx, p.x, p.y, p.size, p.color, p.alpha);
      } else {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size / 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (p.alpha <= 0) {
        celebrationParticles.splice(i, 1);
      }
    }

    requestAnimationFrame(renderAmbient);
  }

  renderAmbient();
})();
