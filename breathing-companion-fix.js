(function () {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const timers = { phase: null, countdown: null };
  const speechVolumes = new WeakMap();
  const activeUtterances = new Set();

  let breathing = false;
  let phases = [];
  let phaseIndex = 0;
  let phaseDeadline = 0;
  let phaseSeconds = 0;
  let cycleCount = 0;

  let companionMuted = false;
  let siteMuted = false;
  let avatarTapArmed = false;

  function lang() {
    const value = (document.documentElement.lang || "ar").toLowerCase();
    if (value.startsWith("fr")) return "fr";
    if (value.startsWith("en")) return "en";
    return "ar";
  }

  const words = {
    ar: {
      companionOn: "الرفيق: يتكلم — إسكات الرفيق",
      companionOff: "الرفيق: صامت — تشغيل صوت الرفيق",
      siteOn: "أصوات الموقع: تعمل",
      siteOff: "أصوات الموقع: صامتة",
      allOn: "كل الأصوات تعمل",
      allOff: "تشغيل كل الأصوات",
      inhale: "شهيق",
      hold: "حبس لطيف",
      exhale: "زفير",
      rest: "راحة",
      ready: "تنفّس بهدوء",
      seconds: "ث",
      avatarMuted: "تم إسكات الرفيق. انقر مرة أخرى لفتح المحادثة.",
      avatarChat: "المحادثة مفتوحة. أنا هنا معك.",
      phaseIn: "شهيق",
      phaseHold: "حبس لطيف",
      phaseOut: "زفير",
      phaseRest: "راحة"
    },
    en: {
      companionOn: "Companion: speaking — Mute companion",
      companionOff: "Companion: silent — Turn companion voice on",
      siteOn: "Site sounds: on",
      siteOff: "Site sounds: muted",
      allOn: "All sounds are on",
      allOff: "Turn all sounds on",
      inhale: "Inhale",
      hold: "Gentle hold",
      exhale: "Exhale",
      rest: "Rest",
      ready: "Breathe gently",
      seconds: "s",
      avatarMuted: "The companion is muted. Tap again to open chat.",
      avatarChat: "Chat is open. I’m here with you.",
      phaseIn: "Inhale",
      phaseHold: "Gentle hold",
      phaseOut: "Exhale",
      phaseRest: "Rest"
    },
    fr: {
      companionOn: "Compagnon : parle — Couper sa voix",
      companionOff: "Compagnon : silencieux — Activer sa voix",
      siteOn: "Sons du site : actifs",
      siteOff: "Sons du site : coupés",
      allOn: "Tous les sons sont actifs",
      allOff: "Activer tous les sons",
      inhale: "Inspiration",
      hold: "Pause douce",
      exhale: "Expiration",
      rest: "Repos",
      ready: "Respirez doucement",
      seconds: "s",
      avatarMuted: "Le compagnon est silencieux. Touchez encore pour ouvrir le chat.",
      avatarChat: "Le chat est ouvert. Je suis là avec vous.",
      phaseIn: "Inspiration",
      phaseHold: "Pause douce",
      phaseOut: "Expiration",
      phaseRest: "Repos"
    }
  };

  function text(key) {
    return words[lang()][key] || words.ar[key] || key;
  }

  function clearBreathingTimers() {
    if (timers.phase !== null) {
      clearTimeout(timers.phase);
      timers.phase = null;
    }
    if (timers.countdown !== null) {
      clearInterval(timers.countdown);
      timers.countdown = null;
    }
  }

  function setCompanionPhase(phase, durationMs) {
    const nodes = [byId("avatar3d"), byId("floatingAvatarBox")].filter(Boolean);
    const classNames = ["breathing-in", "breathing-hold", "breathing-out", "breathing-rest"];

    nodes.forEach((node) => {
      classNames.forEach((name) => node.classList.remove(name));
      if (phase) node.classList.add("breathing-" + phase);
    });

    const orb = byId("breathOrb");
    if (orb) {
      orb.classList.remove("expand", "hold", "shrink", "breathing-fix-rest");
      orb.style.transitionDuration = Math.max(0.25, durationMs / 1000) + "s";

      if (phase === "in") orb.classList.add("expand");
      else if (phase === "hold") orb.classList.add("hold");
      else if (phase === "out") orb.classList.add("shrink");
      else orb.classList.add("breathing-fix-rest");
    }
  }

  function clearPhaseVisuals() {
    setCompanionPhase(null, 0);
    const orb = byId("breathOrb");
    if (orb) {
      orb.classList.remove("expand", "hold", "shrink", "breathing-fix-rest");
      orb.style.transitionDuration = "";
    }
  }

  function phaseLabel(phase) {
    if (phase === "in") return text("inhale");
    if (phase === "hold") return text("hold");
    if (phase === "out") return text("exhale");
    return text("rest");
  }

  function ensureCountdown() {
    let countdown = byId("breathingFixCountdown");
    if (!countdown) {
      countdown = document.createElement("span");
      countdown.id = "breathingFixCountdown";
      countdown.setAttribute("aria-live", "polite");
      const orb = byId("breathOrb");
      if (orb && orb.parentNode) orb.parentNode.insertBefore(countdown, orb.nextSibling);
    }
    return countdown;
  }

  function updateBreathingDisplay() {
    if (!breathing || !phases.length) return;

    const phase = phases[phaseIndex];
    const remaining = Math.max(0, Math.ceil((phaseDeadline - performance.now()) / 1000));
    const orb = byId("breathOrb");

    if (orb) orb.textContent = phaseLabel(phase.name);

    const countdown = ensureCountdown();
    if (countdown) {
      countdown.textContent = remaining + " " + text("seconds");
    }
  }

  function nextBreathingPhase() {
    if (!breathing || !phases.length) return;

    phaseIndex += 1;
    if (phaseIndex >= phases.length) {
      phaseIndex = 0;
      cycleCount += 1;
    }

    beginBreathingPhase();
  }

  function beginBreathingPhase() {
    if (!breathing || !phases.length) return;

    clearBreathingTimers();

    const phase = phases[phaseIndex];
    phaseSeconds = phase.seconds;
    phaseDeadline = performance.now() + phaseSeconds * 1000;

    setCompanionPhase(phase.name, phaseSeconds * 1000);
    updateBreathingDisplay();

    timers.countdown = setInterval(updateBreathingDisplay, 200);
    timers.phase = setTimeout(nextBreathingPhase, phaseSeconds * 1000);
  }

  function stopBreathing() {
    clearBreathingTimers();
    breathing = false;
    phases = [];
    phaseIndex = 0;
    phaseSeconds = 0;

    const orb = byId("breathOrb");
    if (orb) {
      orb.className = "breath-orb";
      orb.textContent = text("ready");
    }

    const countdown = byId("breathingFixCountdown");
    if (countdown) countdown.textContent = "";

    clearPhaseVisuals();
  }

  function parsePattern(pattern) {
    if (String(pattern).toLowerCase() === "box") {
      return [
        { name: "in", seconds: 4 },
        { name: "hold", seconds: 4 },
        { name: "out", seconds: 4 },
        { name: "rest", seconds: 4 }
      ];
    }

    const values = String(pattern || "")
      .match(/\d+/g)
      ?.map(Number)
      .filter((number) => Number.isFinite(number) && number > 0) || [];

    if (values.length < 3) {
      return [
        { name: "in", seconds: 4 },
        { name: "hold", seconds: 4 },
        { name: "out", seconds: 6 }
      ];
    }

    const result = [
      { name: "in", seconds: values[0] },
      { name: "hold", seconds: values[1] },
      { name: "out", seconds: values[2] }
    ];

    if (values.length > 3 && values[3] > 0) {
      result.push({ name: "rest", seconds: values[3] });
    }
    return result;
  }

  function startBreathing(pattern) {
    // Every restart (including pattern changes) disposes the previous schedule.
    clearBreathingTimers();
    breathing = true;
    phases = parsePattern(pattern);
    phaseIndex = 0;
    cycleCount = 0;
    beginBreathingPhase();
  }

  function updateVoiceButtons() {
    const companionButton = byId("headerCompanionVoiceBtn");
    if (companionButton) {
      const label = companionButton.querySelector(".breathing-fix-voice-label");
      const companionText = companionMuted ? text("companionOff") : text("companionOn");
      companionButton.classList.toggle("is-muted", companionMuted);
      companionButton.setAttribute("aria-pressed", String(!companionMuted));
      companionButton.setAttribute("aria-label", companionText);
      companionButton.title = companionText;
      if (label) label.textContent = companionText;
    }

    const siteButton = byId("btnBottomPauseAudio");
    if (siteButton) {
      const siteText = siteMuted ? text("siteOff") : text("siteOn");
      siteButton.setAttribute("aria-pressed", String(siteMuted));
      siteButton.setAttribute("aria-label", siteText);
      siteButton.title = siteText;
      siteButton.textContent = siteMuted ? "🔇 " + siteText : "🔊 " + siteText;
    }

    const allButton = byId("breathingFixAllSoundsBtn");
    if (allButton) {
      const allMuted = companionMuted && siteMuted;
      const allText = allMuted ? text("allOff") : text("allOn");
      allButton.setAttribute("aria-pressed", String(allMuted));
      allButton.setAttribute("aria-label", allText);
      allButton.title = allText;
      allButton.textContent = allMuted ? "🔇 " + allText : "🔊 " + allText;
    }
  }

  function setCompanionMuted(muted) {
    companionMuted = Boolean(muted);
    avatarTapArmed = false;
    updateSpeechVolumes();
    updateVoiceButtons();
  }

  function setSiteMutedByExistingControl() {
    const button = byId("btnBottomPauseAudio");
    if (button) {
      // Keep the existing app's pause/resume implementation as the source of truth.
      button.click();
    } else {
      siteMuted = !siteMuted;
      updateSpeechVolumes();
      updateVoiceButtons();
    }
  }

  function toggleAllSounds() {
    const currentlyAllMuted = companionMuted && siteMuted;
    if (currentlyAllMuted) {
      setCompanionMuted(false);
      if (siteMuted) setSiteMutedByExistingControl();
    } else {
      setCompanionMuted(true);
      if (!siteMuted) setSiteMutedByExistingControl();
    }
  }

  function companionUtterance(utterance) {
    const phrase = String(utterance.text || "").trim();
    if (breathing) return false;

    const displayedText = [
      byId("companionQuoteDisplay")?.textContent,
      byId("floatingBubbleText")?.textContent,
      document.querySelector("#chatMessages .msg.ai:last-child")?.textContent
    ].filter(Boolean);

    return displayedText.some((value) => value.trim() === phrase);
  }

  function updateSpeechVolumes() {
    activeUtterances.forEach((utterance) => {
      const originalVolume = speechVolumes.get(utterance);
      if (typeof originalVolume !== "number") return;

      const isCompanion = companionUtterance(utterance);
      const muted = isCompanion ? companionMuted : siteMuted;
      utterance.volume = muted ? 0 : originalVolume;
    });
  }

  function installSpeechControls() {
    const synthesis = window.speechSynthesis;
    if (!synthesis || typeof synthesis.speak !== "function" || synthesis.__breathingFixWrapped) return;

    const originalSpeak = synthesis.speak.bind(synthesis);
    synthesis.speak = function (utterance) {
      if (!utterance) return originalSpeak(utterance);

      const originalVolume = Number.isFinite(utterance.volume) ? utterance.volume : 1;
      speechVolumes.set(utterance, originalVolume);
      activeUtterances.add(utterance);

      const finish = () => activeUtterances.delete(utterance);
      utterance.addEventListener?.("end", finish, { once: true });
      utterance.addEventListener?.("error", finish, { once: true });

      const isCompanion = companionUtterance(utterance);
      utterance.volume = (isCompanion ? companionMuted : siteMuted) ? 0 : originalVolume;
      return originalSpeak(utterance);
    };
    synthesis.__breathingFixWrapped = true;
  }

  function companionImageSource() {
    const svg = byId("floatingAvatarSvg")?.querySelector("svg") ||
      byId("avatar3d")?.querySelector("svg");

    if (!svg) return "";
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg.outerHTML);
  }

  function addHeaderCompanionButton() {
    if (byId("headerCompanionVoiceBtn")) return;

    const rightSide = document.querySelector(".header-sub-right");
    if (!rightSide) return;

    const button = document.createElement("button");
    button.type = "button";
    button.id = "headerCompanionVoiceBtn";
    button.className = "btn-pill";
    button.dataset.breathingFixControl = "companion";
    button.setAttribute("aria-pressed", "false");

    const image = document.createElement("img");
    image.alt = "";
    image.setAttribute("aria-hidden", "true");
    image.src = companionImageSource();

    const label = document.createElement("span");
    label.className = "breathing-fix-voice-label";
    button.append(image, label);
    rightSide.insertBefore(button, rightSide.firstChild);
  }

  function addAllSoundsButton() {
    if (byId("breathingFixAllSoundsBtn")) return;

    const bar = byId("bottomSoundBar");
    if (!bar) return;

    const controls = document.createElement("div");
    controls.id = "breathingFixSoundControls";

    const button = document.createElement("button");
    button.type = "button";
    button.id = "breathingFixAllSoundsBtn";
    button.className = "btn-pill";
    button.dataset.breathingFixControl = "all";
    controls.appendChild(button);

    const existingControls = bar.querySelector(":scope > div:nth-child(2)");
    if (existingControls) existingControls.appendChild(controls);
    else bar.appendChild(controls);
  }

  function handleAvatarTap(event) {
    event.preventDefault();
    event.stopImmediatePropagation();

    if (!avatarTapArmed) {
      if (!companionMuted) setCompanionMuted(true);
      avatarTapArmed = true;

      const bubbleButton = byId("btnToggleBubble");
      if (bubbleButton) bubbleButton.click();

      const bubble = byId("floatingBubbleText");
      if (bubble) bubble.textContent = text("avatarMuted");
      return;
    }

    avatarTapArmed = false;
    setCompanionMuted(false);

    const bubbleButton = byId("btnToggleBubble");
    if (bubbleButton && byId("floatingSpeechBubble")?.classList.contains("chat-panel-hidden")) {
      bubbleButton.click();
    }

    const displayed = byId("companionQuoteDisplay")?.textContent?.trim();
    const message = displayed || text("avatarChat");
    if (window.speechSynthesis && "SpeechSynthesisUtterance" in window) {
      const utterance = new SpeechSynthesisUtterance(message);
      utterance.lang = document.documentElement.lang || "ar";
      window.speechSynthesis.speak(utterance);
    }
  }

  function installControls() {
    addHeaderCompanionButton();
    addAllSoundsButton();
    installSpeechControls();
    updateVoiceButtons();

    const companionButton = byId("headerCompanionVoiceBtn");
    companionButton?.addEventListener("click", () => {
      setCompanionMuted(!companionMuted);
    });

    byId("breathingFixAllSoundsBtn")?.addEventListener("click", toggleAllSounds);

    document.addEventListener("click", (event) => {
      const target = event.target.closest?.("[data-action]");
      if (!target) return;

      const action = target.dataset.action;

      if (target.dataset.breathingFixControl === "companion") {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (target.dataset.breathingFixControl === "all") {
        event.preventDefault();
        event.stopImmediatePropagation();
        return;
      }

      if (action === "startBreathing") {
        event.preventDefault();
        event.stopImmediatePropagation();
        startBreathing(target.dataset.pattern);
        return;
      }

      if (action === "stopBreathing") {
        event.preventDefault();
        event.stopImmediatePropagation();
        stopBreathing();
        return;
      }

      if (action === "togglePauseAudio") {
        // This is the existing site-sounds-only pause/resume control.
        siteMuted = !siteMuted;
        updateSpeechVolumes();
        updateVoiceButtons();
      } else if (action === "stopAllAudio") {
        // Retain the original stop behavior; synchronize the added controls.
        siteMuted = true;
        companionMuted = true;
        updateSpeechVolumes();
        updateVoiceButtons();
      }
    }, true);

    [byId("floatingAvatarBox"), byId("avatar3d")].filter(Boolean).forEach((avatar) => {
      avatar.addEventListener("click", handleAvatarTap, true);
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installControls, { once: true });
  } else {
    installControls();
  }
})();
