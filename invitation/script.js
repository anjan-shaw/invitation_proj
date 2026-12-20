(() => {
  "use strict";

  /* --------------------------------------------------------------------------
     Constants & State
     -------------------------------------------------------------------------- */
  const EVENT = {
    title: "The Placement Celebration",
    venue: "Horroze Restaurant",
    shortVenue: "HORROZE",
    address: "CIPET, Balu Ghat City Center Road, Haldia, West Bengal 721657",
    defaultMapsUrl:
      "https://www.google.com/maps/dir//Horroze+Restaurant,+Cipet,+Balu+Ghat+City+Center,+Road,+Haldia,+West+Bengal+721657/@22.0466868,88.0607232,14z/data=!4m8!4m7!1m0!1m5!1m1!1s0x3a02f0bf5e0b613f:0xdb39a0c5025d52c4!2m2!1d88.0743907!2d22.0598845?entry=ttu&g_ep=EgoyMDI2MTIxNi4wIKXMDSoASAFQAw%3D%3D",
    dateLabel: "20/12/2026",
    timeLabel: "7:30 PM",
    start: new Date(2026, 11, 20, 19, 30, 0), // Local: 20 Dec 2026, 7:30 PM
    end: new Date(2026, 11, 20, 22, 30, 0),
  };

  const STORAGE_KEY = "placement_invite_horroze_rsvps_v1";
  const MY_RSVP_KEY = "placement_invite_horroze_my_rsvp_v1";
  const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const weekdayName = EVENT.start.toLocaleDateString(undefined, { weekday: "long" });

  let personalization = {
    host: "",
    company: "",
    map: "",
    note: "",
  };

  let rsvps = loadJSON(STORAGE_KEY, []);
  let myRsvp = loadJSON(MY_RSVP_KEY, null);

  /* --------------------------------------------------------------------------
     DOM Helpers
     -------------------------------------------------------------------------- */
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  function loadJSON(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJSON(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Storage may be disabled in private contexts
    }
  }

  let toastTimer = null;
  function showToast(msg) {
    const toast = $("#toast");
    if (!toast) return;
    toast.textContent = msg;
    toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove("is-visible"), 2600);
  }

  /* --------------------------------------------------------------------------
     Set Dynamic Weekday & Personalization from URL
     -------------------------------------------------------------------------- */
  function readUrlPersonalization() {
    const params = new URLSearchParams(window.location.search);
    personalization = {
      host: (params.get("host") || "").trim().slice(0, 36),
      company: (params.get("company") || "").trim().slice(0, 55),
      map: (params.get("map") || "").trim().slice(0, 200),
      note: (params.get("note") || "").trim().slice(0, 180),
    };
  }

  function buildMapsUrl() {
    const raw = personalization.map;
    if (!raw) {
      return EVENT.defaultMapsUrl;
    }
    try {
      const parsed = new URL(raw);
      if (parsed.protocol === "https:" || parsed.protocol === "http:") {
        return parsed.href;
      }
    } catch {
      // Not a URL — treat as address query
    }
    return "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(EVENT.venue + " " + raw);
  }

  function buildShareUrl() {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    if (personalization.host) url.searchParams.set("host", personalization.host);
    if (personalization.company) url.searchParams.set("company", personalization.company);
    if (personalization.map) url.searchParams.set("map", personalization.map);
    if (personalization.note) url.searchParams.set("note", personalization.note);
    return url.toString();
  }

  function applyPersonalization() {
    const ticketWeekday = $("#ticket-weekday");
    const venueWeekday = $("#venue-weekday");
    if (ticketWeekday) ticketWeekday.textContent = weekdayName.toUpperCase();
    if (venueWeekday) venueWeekday.textContent = weekdayName;

    // Host line on ticket
    const hostLine = $("#ticket-host-line");
    if (hostLine) {
      hostLine.textContent = "HOSTED BY: ";
      const strong = document.createElement("strong");
      strong.textContent = personalization.host
        ? personalization.host.toUpperCase() + " (MY TREAT)"
        : "ME (MY TREAT)";
      hostLine.appendChild(strong);
    }

    // Company badge
    const companyBadge = $("#hero-company-badge");
    const companyVal = $("#hero-company-value");
    if (companyBadge && companyVal) {
      if (personalization.company) {
        companyVal.textContent = personalization.company;
        companyBadge.classList.remove("hidden");
      } else {
        companyBadge.classList.add("hidden");
      }
    }

    // Lead message
    const heroLead = $("#hero-lead-text");
    if (heroLead) {
      if (personalization.note) {
        heroLead.textContent = personalization.note;
      } else {
        heroLead.innerHTML =
          "The interviews are over, the offer is signed, and now it’s time to celebrate with the people who survived the chaos with me. First round of good times is on me at <strong>Horroze Restaurant</strong>, Haldia.";
      }
    }

    // Map link & address note
    const mapsLink = $("#maps-link");
    const venueNote = $("#venue-address-note");
    const venueSub = $("#ticket-venue-sub");
    if (mapsLink) mapsLink.href = buildMapsUrl();
    if (venueNote) {
      const isUrl = /^https?:\/\//i.test(personalization.map);
      if (personalization.map && !isUrl) {
        venueNote.textContent = `${personalization.map} — meet me at Horroze Restaurant at 7:30 PM sharp!`;
        if (venueSub) venueSub.textContent = "CHECK DIRECTIONS";
      } else {
        venueNote.textContent = EVENT.address;
        if (venueSub) venueSub.textContent = "HALDIA · 721657";
      }
    }

    // Envelope subtitle personalization
    const envSub = $(".envelope-sub");
    if (envSub) {
      envSub.textContent = "";
      envSub.append(
        personalization.host
          ? `${personalization.host} says: finally, a message that isn’t “we regret to inform you.”`
          : "Finally, a message that isn’t “we regret to inform you.”"
      );
      envSub.appendChild(document.createElement("br"));
      envSub.append("Break the seal for your pass to ");
      const strong = document.createElement("strong");
      strong.textContent = "Horroze Restaurant · 7:30 PM";
      envSub.appendChild(strong);
      envSub.append(".");
    }

    // Page title
    document.title = personalization.host
      ? `${personalization.host}'s Placement Celebration · Horroze Restaurant · 20 Dec 2026`
      : "It's Official — Placement Celebration at Horroze Restaurant · 20 Dec 2026";
  }

  /* --------------------------------------------------------------------------
     Confetti Canvas Physics
     -------------------------------------------------------------------------- */
  const confettiCanvas = $("#confetti-canvas");
  const ctx = confettiCanvas ? confettiCanvas.getContext("2d") : null;
  let particles = [];
  let confettiRaf = null;

  function resizeConfetti() {
    if (!confettiCanvas) return;
    confettiCanvas.width = window.innerWidth;
    confettiCanvas.height = window.innerHeight;
  }
  window.addEventListener("resize", resizeConfetti);
  resizeConfetti();

  function launchConfetti(originX, originY, count = 80) {
    if (!ctx || REDUCED_MOTION) return;
    const colors = ["#E0A93E", "#F0CA75", "#F5EFE6", "#D64531", "#6F8068"];
    const x = originX ?? window.innerWidth * 0.5;
    const y = originY ?? window.innerHeight * 0.42;

    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 3 + Math.random() * 9;
      particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 3.5,
        size: 5 + Math.random() * 6,
        color: colors[i % colors.length],
        rotation: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.24,
        alpha: 1,
        shape: Math.random() > 0.45 ? "rect" : "circle",
        gravity: 0.22 + Math.random() * 0.08,
        drag: 0.985,
      });
    }

    if (!confettiRaf) {
      confettiRaf = requestAnimationFrame(stepConfetti);
    }
  }

  function stepConfetti() {
    if (!ctx || !confettiCanvas) return;
    ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);

    particles = particles.filter((p) => p.alpha > 0.02 && p.y < confettiCanvas.height + 30);

    for (const p of particles) {
      p.vx *= p.drag;
      p.vy *= p.drag;
      p.vy += p.gravity;
      p.x += p.vx;
      p.y += p.vy;
      p.rotation += p.vRot;
      p.alpha -= 0.011;

      ctx.save();
      ctx.globalAlpha = Math.max(0, p.alpha);
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      if (p.shape === "rect") {
        ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.42, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    if (particles.length > 0) {
      confettiRaf = requestAnimationFrame(stepConfetti);
    } else {
      confettiRaf = null;
      ctx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
    }
  }

  /* --------------------------------------------------------------------------
     Envelope / Wax Seal Opening
     -------------------------------------------------------------------------- */
  const overlay = $("#envelope-overlay");
  const mainSite = $("#invite-main");
  const openBtn = $("#open-invite-btn");
  const skipBtn = $("#skip-seal-btn");
  const replayBtn = $("#replay-envelope-btn");

  function openInvitation(withBurst = true) {
    if (!overlay || !mainSite) return;
    if (withBurst && openBtn) {
      const r = openBtn.getBoundingClientRect();
      launchConfetti(r.left + r.width / 2, r.top + r.height / 2, 95);
    }

    overlay.classList.add("is-opening");
    document.body.classList.remove("locked");
    mainSite.classList.add("is-visible");
    mainSite.removeAttribute("aria-hidden");

    setTimeout(() => {
      overlay.classList.add("is-gone");
      triggerScrollReveals();
    }, 520);
  }

  function replayEnvelope() {
    if (!overlay || !mainSite) return;
    window.scrollTo({ top: 0, behavior: "smooth" });
    overlay.classList.remove("is-gone", "is-opening");
    document.body.classList.add("locked");
    mainSite.setAttribute("aria-hidden", "true");
  }

  openBtn?.addEventListener("click", () => openInvitation(true));
  skipBtn?.addEventListener("click", () => openInvitation(false));
  replayBtn?.addEventListener("click", replayEnvelope);

  /* --------------------------------------------------------------------------
     Scroll Reveals
     -------------------------------------------------------------------------- */
  function triggerScrollReveals() {
    const items = $$(".reveal");
    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("is-in"));
      return;
    }
    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );
    items.forEach((el) => obs.observe(el));
  }

  /* --------------------------------------------------------------------------
     3D Interactive Ticket Tilt & Foil Glare
     -------------------------------------------------------------------------- */
  const ticket = $("#hero-ticket");
  if (ticket && !REDUCED_MOTION) {
    ticket.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const rect = ticket.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width;
      const py = (e.clientY - rect.top) / rect.height;
      const rotY = (px - 0.5) * 10;
      const rotX = (0.5 - py) * 8;
      ticket.style.transform = `rotateX(${rotX.toFixed(2)}deg) rotateY(${rotY.toFixed(2)}deg)`;
      ticket.style.setProperty("--mx", `${(px * 100).toFixed(1)}%`);
      ticket.style.setProperty("--my", `${(py * 100).toFixed(1)}%`);
    });

    ticket.addEventListener("pointerleave", () => {
      ticket.style.transform = "rotateX(0deg) rotateY(0deg)";
    });
  }

  /* --------------------------------------------------------------------------
     Live Countdown Timer
     -------------------------------------------------------------------------- */
  const cdDaysWrap = $("#cd-days-wrap");
  const cdDays = $("#cd-days");
  const cdHours = $("#cd-hours");
  const cdMins = $("#cd-mins");
  const cdSecs = $("#cd-secs");
  const cdMsg = $("#countdown-message");
  const liveStatusText = $("#live-status-text");

  function pad(n) {
    return String(Math.max(0, Math.floor(n))).padStart(2, "0");
  }

  function updateCountdown() {
    const now = new Date();
    const diff = EVENT.start.getTime() - now.getTime();
    const afterEnd = now.getTime() > EVENT.end.getTime();

    if (diff <= 0 && !afterEnd) {
      cdDaysWrap?.classList.add("hidden");
      if (cdHours) cdHours.textContent = "00";
      if (cdMins) cdMins.textContent = "00";
      if (cdSecs) cdSecs.textContent = "00";
      if (cdMsg) cdMsg.textContent = "It’s party time — see you inside Horroze Restaurant!";
      if (liveStatusText) liveStatusText.textContent = "HAPPENING NOW · AT HORROZE";
      return;
    }

    if (afterEnd) {
      cdDaysWrap?.classList.add("hidden");
      if (cdHours) cdHours.textContent = "20";
      if (cdMins) cdMins.textContent = "12";
      if (cdSecs) cdSecs.textContent = "26";
      if (cdMsg) cdMsg.textContent = "One for the books — thanks for celebrating at Horroze Restaurant!";
      if (liveStatusText) liveStatusText.textContent = "20 DEC 2026 · WHAT A NIGHT";
      return;
    }

    const totalSec = Math.floor(diff / 1000);
    const days = Math.floor(totalSec / 86400);
    const hours = Math.floor((totalSec % 86400) / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;

    if (days > 0) {
      cdDaysWrap?.classList.remove("hidden");
      if (cdDays) cdDays.textContent = pad(days);
      if (liveStatusText) liveStatusText.textContent = `IN ${days} DAY${days === 1 ? "" : "S"} · HORROZE AT 7:30 PM`;
      if (cdMsg) cdMsg.textContent = `Counting down to ${weekdayName}, 20 Dec 2026 at Horroze Restaurant`;
    } else {
      cdDaysWrap?.classList.add("hidden");
      if (liveStatusText) liveStatusText.textContent = "TONIGHT · 7:30 PM AT HORROZE";
      if (cdMsg) cdMsg.textContent = "Today’s the night — doors open at 7:30 PM at Horroze Restaurant!";
    }

    if (cdHours) cdHours.textContent = pad(hours);
    if (cdMins) cdMins.textContent = pad(mins);
    if (cdSecs) cdSecs.textContent = pad(secs);
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* --------------------------------------------------------------------------
     Interactive Agenda Timeline
     -------------------------------------------------------------------------- */
  const agendaItems = $$(".agenda-item");
  agendaItems.forEach((item) => {
    const activate = () => {
      agendaItems.forEach((el) => el.classList.remove("is-active"));
      item.classList.add("is-active");
    };
    item.addEventListener("click", activate);
    item.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        activate();
      }
    });
  });

  /* --------------------------------------------------------------------------
     Calendar (.ics), Copy Details, & Share
     -------------------------------------------------------------------------- */
  function toIcsLocal(date) {
    return (
      date.getFullYear() +
      pad(date.getMonth() + 1) +
      pad(date.getDate()) +
      "T" +
      pad(date.getHours()) +
      pad(date.getMinutes()) +
      "00"
    );
  }

  function downloadICS() {
    const summary = personalization.host
      ? `${personalization.host}'s Placement Celebration`
      : "Placement Celebration Party";
    const loc =
      personalization.map && !/^https?:\/\//i.test(personalization.map)
        ? `${EVENT.venue}, ${personalization.map}`
        : `${EVENT.venue}, ${EVENT.address}`;
    const desc = `Officially placed! Come celebrate at ${loc} starting at 7:30 PM. Directions: ${buildMapsUrl()}`;

    const ics = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Placement Invite//Horroze Restaurant 2026//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:placement-horroze-20261220@invite`,
      `DTSTAMP:${toIcsLocal(new Date())}`,
      `DTSTART:${toIcsLocal(EVENT.start)}`,
      `DTEND:${toIcsLocal(EVENT.end)}`,
      `SUMMARY:${summary}`,
      `LOCATION:${loc}`,
      `DESCRIPTION:${desc}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "placement-celebration-horroze.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 1500);
    showToast("Calendar invite downloaded (.ics)!");
  }

  function inviteText() {
    const who = personalization.host ? `It's official — ${personalization.host} got placed!` : "It's official — I got placed!";
    const companyLine = personalization.company ? `\nNext chapter: ${personalization.company}` : "";
    const shareUrl = buildShareUrl();
    const urlPart = shareUrl.startsWith("http") ? `\nOpen your pass: ${shareUrl}` : "";
    return `${who}${companyLine}\n\nCome celebrate with me!\nVenue: ${EVENT.venue}\nAddress: ${EVENT.address}\nDate: ${weekdayName}, 20/12/2026\nTime: ${EVENT.timeLabel} onwards\nDirections: ${buildMapsUrl()}${urlPart}`;
  }

  async function copyText(text, successMsg) {
    try {
      await navigator.clipboard.writeText(text);
      showToast(successMsg);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand("copy");
        showToast(successMsg);
      } catch {
        showToast("Could not copy — please copy manually.");
      }
      ta.remove();
    }
  }

  async function shareInvite() {
    const text = inviteText();
    if (navigator.share) {
      try {
        await navigator.share({
          title: "Placement Celebration at Horroze Restaurant",
          text,
        });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    const waUrl = "https://wa.me/?text=" + encodeURIComponent(text);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  }

  $("#download-ics-btn")?.addEventListener("click", downloadICS);
  $("#share-whatsapp-btn")?.addEventListener("click", shareInvite);
  $("#footer-share-btn")?.addEventListener("click", shareInvite);
  $("#copy-details-btn")?.addEventListener("click", () => {
    copyText(
      `Placement Celebration at ${EVENT.venue}\nAddress: ${EVENT.address}\nDate: ${weekdayName}, 20/12/2026\nTime: ${EVENT.timeLabel} onwards\nDirections: ${buildMapsUrl()}`,
      "Event details copied!"
    );
  });

  /* --------------------------------------------------------------------------
     RSVP Form, Hero Stamp & Crew Ledger
     -------------------------------------------------------------------------- */
  const rsvpForm = $("#rsvp-form");
  const memoConfirmed = $("#memo-confirmed");
  const confirmedStamp = $("#confirmed-stamp");
  const confirmedTitle = $("#confirmed-title");
  const confirmedDesc = $("#confirmed-desc");
  const ticketStamp = $("#ticket-stamp");
  const ticketStampLabel = $("#ticket-stamp-label");
  const ticketStampName = $("#ticket-stamp-name");
  const ticketStampBtn = $("#ticket-stamp-btn");
  const crewList = $("#crew-list");
  const crewEmpty = $("#crew-empty");
  const crewCount = $("#crew-count");

  function statusMeta(status) {
    if (status === "in") {
      return { stamp: "ACCEPTED", pill: "I'm In", pillClass: "crew-pill--in", modClass: "" };
    }
    if (status === "maybe") {
      return { stamp: "MAYBE", pill: "Maybe", pillClass: "crew-pill--maybe", modClass: "is-maybe" };
    }
    return { stamp: "DECLINED", pill: "Out", pillClass: "crew-pill--out", modClass: "is-out" };
  }

  function applyHeroStamp(entry) {
    if (!ticketStamp || !ticketStampLabel || !ticketStampName) return;
    if (!entry) {
      ticketStamp.classList.add("hidden");
      if (ticketStampBtn) ticketStampBtn.textContent = "Stamp Pass →";
      return;
    }
    const meta = statusMeta(entry.status);
    ticketStamp.classList.remove("hidden", "is-maybe", "is-out");
    if (meta.modClass) ticketStamp.classList.add(meta.modClass);
    ticketStampLabel.textContent = meta.stamp;
    ticketStampName.textContent = entry.name.toUpperCase();
    if (ticketStampBtn) ticketStampBtn.textContent = "Pass Stamped ✓";
  }

  function showConfirmedMemo(entry) {
    if (!rsvpForm || !memoConfirmed || !confirmedStamp || !confirmedTitle || !confirmedDesc) return;
    const meta = statusMeta(entry.status);
    rsvpForm.classList.add("hidden");
    memoConfirmed.classList.remove("hidden");

    confirmedStamp.classList.remove("is-maybe", "is-out");
    if (meta.modClass) confirmedStamp.classList.add(meta.modClass);
    confirmedStamp.textContent = meta.stamp;

    if (entry.status === "in") {
      confirmedTitle.textContent = `See you tonight, ${entry.name}!`;
      confirmedDesc.textContent = `Your pass is stamped for Horroze Restaurant, Haldia on 20 Dec 2026 at 7:30 PM. Don’t be late!`;
    } else if (entry.status === "maybe") {
      confirmedTitle.textContent = `Hope you make it, ${entry.name}!`;
      confirmedDesc.textContent = `We’ll keep a seat warm at Horroze Restaurant from 7:30 PM onwards.`;
    } else {
      confirmedTitle.textContent = `We’ll miss you, ${entry.name}.`;
      confirmedDesc.textContent = `If your plans change before 7:30 PM, your pass is still valid at Horroze Restaurant.`;
    }
  }

  function renderCrew() {
    if (!crewList || !crewEmpty || !crewCount) return;
    const inCount = rsvps.filter((r) => r.status === "in").length;
    crewCount.textContent = `${inCount} IN`;

    crewList.innerHTML = "";
    if (rsvps.length === 0) {
      crewEmpty.classList.remove("hidden");
      return;
    }
    crewEmpty.classList.add("hidden");

    rsvps.forEach((entry) => {
      const meta = statusMeta(entry.status);
      const li = document.createElement("li");
      li.className = "crew-item";

      const top = document.createElement("div");
      top.className = "crew-item__top";

      const name = document.createElement("span");
      name.className = "crew-item__name";
      name.textContent = entry.name;

      const right = document.createElement("div");
      right.className = "crew-item__right";

      const pill = document.createElement("span");
      pill.className = `crew-pill ${meta.pillClass}`;
      pill.textContent = meta.pill;

      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "crew-remove";
      removeBtn.setAttribute("aria-label", `Remove ${entry.name}`);
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        rsvps = rsvps.filter((item) => item.id !== entry.id);
        saveJSON(STORAGE_KEY, rsvps);
        if (myRsvp && myRsvp.id === entry.id) {
          myRsvp = null;
          saveJSON(MY_RSVP_KEY, null);
          applyHeroStamp(null);
          rsvpForm?.classList.remove("hidden");
          memoConfirmed?.classList.add("hidden");
        }
        renderCrew();
        showToast("Entry removed from ledger.");
      });

      right.append(pill, removeBtn);
      top.append(name, right);
      li.appendChild(top);

      if (entry.note) {
        const noteEl = document.createElement("div");
        noteEl.className = "crew-item__meta";
        noteEl.textContent = `“${entry.note}”`;
        li.appendChild(noteEl);
      }

      if (entry.craving) {
        const cravEl = document.createElement("div");
        cravEl.className = "crew-item__craving";
        cravEl.textContent = `Request: ${entry.craving}`;
        li.appendChild(cravEl);
      }

      crewList.appendChild(li);
    });
  }

  rsvpForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const nameInput = $("#guest-name");
    const cravingInput = $("#guest-craving");
    const noteInput = $("#guest-note");
    const statusInput = rsvpForm.querySelector('input[name="status"]:checked');

    const name = (nameInput?.value || "").trim();
    if (!name) {
      showToast("Please add your name first!");
      nameInput?.focus();
      return;
    }

    const entry = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name,
      status: statusInput ? statusInput.value : "in",
      craving: (cravingInput?.value || "").trim(),
      note: (noteInput?.value || "").trim(),
      createdAt: new Date().toISOString(),
    };

    // Update or prepend
    rsvps = [entry, ...rsvps.filter((r) => !(myRsvp && r.id === myRsvp.id))];
    myRsvp = entry;
    saveJSON(STORAGE_KEY, rsvps);
    saveJSON(MY_RSVP_KEY, myRsvp);

    applyHeroStamp(entry);
    showConfirmedMemo(entry);
    renderCrew();

    if (entry.status === "in") {
      launchConfetti(window.innerWidth * 0.5, window.innerHeight * 0.45, 110);
      showToast("Offer accepted! Your pass is stamped.");
    } else if (entry.status === "maybe") {
      launchConfetti(window.innerWidth * 0.5, window.innerHeight * 0.45, 45);
      showToast("Noted! Hope to see you at Horroze Restaurant.");
    } else {
      showToast("Response recorded.");
    }
  });

  $("#edit-rsvp-btn")?.addEventListener("click", () => {
    if (!rsvpForm || !memoConfirmed) return;
    rsvpForm.classList.remove("hidden");
    memoConfirmed.classList.add("hidden");
    if (myRsvp) {
      $("#guest-name").value = myRsvp.name || "";
      $("#guest-craving").value = myRsvp.craving || "";
      $("#guest-note").value = myRsvp.note || "";
      const radio = rsvpForm.querySelector(`input[name="status"][value="${myRsvp.status}"]`);
      if (radio) radio.checked = true;
    }
  });

  /* --------------------------------------------------------------------------
     Downloadable PNG Evening Pass Generator (Canvas)
     -------------------------------------------------------------------------- */
  function drawRoundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function downloadPassPNG() {
    const canvas = $("#pass-export-canvas");
    if (!canvas) return;
    const c = canvas.getContext("2d");
    if (!c) return;

    const W = 1200;
    const H = 630;
    const entry = myRsvp || { name: "FRIEND", status: "in" };
    const meta = statusMeta(entry.status);

    // Background espresso
    c.fillStyle = "#0F0D0B";
    c.fillRect(0, 0, W, H);

    // Warm radial glow
    const glow = c.createRadialGradient(320, 140, 20, 320, 140, 620);
    glow.addColorStop(0, "rgba(224,169,62,0.22)");
    glow.addColorStop(1, "rgba(15,13,11,0)");
    c.fillStyle = glow;
    c.fillRect(0, 0, W, H);

    // Ticket body (cream paper)
    const tx = 70;
    const ty = 78;
    const tw = 1060;
    const th = 474;

    const grad = c.createLinearGradient(tx, ty, tx + tw, ty + th);
    grad.addColorStop(0, "#FBF6EE");
    grad.addColorStop(0.6, "#F1E7D7");
    grad.addColorStop(1, "#E7D7BE");
    drawRoundRect(c, tx, ty, tw, th, 28);
    c.fillStyle = grad;
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = "rgba(224,169,62,0.85)";
    c.stroke();

    // Inner dashed perforation
    const perfX = 835;
    c.save();
    c.strokeStyle = "rgba(26,21,17,0.25)";
    c.setLineDash([10, 10]);
    c.lineWidth = 2.5;
    c.beginPath();
    c.moveTo(perfX, ty + 28);
    c.lineTo(perfX, ty + th - 28);
    c.stroke();
    c.restore();

    // Cutout notches
    c.fillStyle = "#0F0D0B";
    c.beginPath();
    c.arc(perfX, ty, 24, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.arc(perfX, ty + th, 24, 0, Math.PI * 2);
    c.fill();

    // Top metadata line
    c.fillStyle = "#7C6648";
    c.font = '600 18px "JetBrains Mono", monospace';
    c.fillText("EVENING PASS · FIRST EDITION", tx + 54, ty + 62);
    c.fillText("NO. PL-2012-26", perfX - 210, ty + 62);

    c.strokeStyle = "rgba(26,21,17,0.16)";
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(tx + 54, ty + 82);
    c.lineTo(perfX - 42, ty + 82);
    c.stroke();

    // Main title
    c.fillStyle = "#1A1511";
    c.font = '700 66px "Playfair Display", Georgia, serif';
    c.fillText("The Placement", tx + 54, ty + 168);
    c.fillStyle = "#A16A12";
    c.font = 'italic 700 68px "Playfair Display", Georgia, serif';
    c.fillText("Celebration", tx + 54, ty + 240);

    c.fillStyle = "#5F5347";
    c.font = '500 22px "Space Grotesk", sans-serif';
    c.fillText("Good food, loud laughs & zero DSA questions.", tx + 54, ty + 286);

    // Detail divider lines
    c.save();
    c.strokeStyle = "rgba(26,21,17,0.22)";
    c.setLineDash([6, 6]);
    c.lineWidth = 1.5;
    c.beginPath();
    c.moveTo(tx + 54, ty + 318);
    c.lineTo(perfX - 42, ty + 318);
    c.moveTo(tx + 54, ty + 408);
    c.lineTo(perfX - 42, ty + 408);
    c.stroke();
    c.restore();

    // 3 detail columns
    const cols = [
      { label: "DATE", val: "20 DEC 2026", sub: weekdayName.toUpperCase() },
      { label: "TIME", val: "7:30 PM", sub: "ONWARDS" },
      { label: "VENUE", val: "HORROZE", sub: "HALDIA · 721657" },
    ];
    cols.forEach((col, i) => {
      const cx = tx + 54 + i * 240;
      c.fillStyle = "#846D4C";
      c.font = '600 15px "JetBrains Mono", monospace';
      c.fillText(col.label, cx, ty + 344);
      c.fillStyle = "#1A1511";
      c.font = '700 28px "Space Grotesk", sans-serif';
      c.fillText(col.val, cx, ty + 378);
      c.fillStyle = "#6D5F4D";
      c.font = '500 14px "JetBrains Mono", monospace';
      c.fillText(col.sub, cx, ty + 398);
    });

    // Footer line
    c.fillStyle = "#6D5F4D";
    c.font = '600 16px "JetBrains Mono", monospace';
    const hostTxt = personalization.host
      ? `HOSTED BY: ${personalization.host.toUpperCase()} (MY TREAT)`
      : "HOSTED BY: ME (MY TREAT)";
    c.fillText(hostTxt, tx + 54, ty + 442);

    // Right stub
    c.fillStyle = "#846D4C";
    c.font = '600 16px "JetBrains Mono", monospace';
    c.textAlign = "center";
    const stubMid = perfX + (tx + tw - perfX) / 2;
    c.fillText("ADMIT", stubMid, ty + 115);

    c.fillStyle = "#1A1511";
    c.font = '700 44px "Playfair Display", Georgia, serif';
    c.fillText("ONE", stubMid, ty + 168);
    c.fillText("FRIEND", stubMid, ty + 216);

    c.fillStyle = "#7C6648";
    c.font = '600 15px "JetBrains Mono", monospace';
    c.fillText(entry.name.toUpperCase().slice(0, 18), stubMid, ty + 266);

    // Faux barcode on stub
    const bxStart = stubMid - 78;
    const barPattern = [4, 2, 6, 2, 3, 7, 2, 4, 3, 6, 2, 4, 2, 6, 3, 5, 2, 5, 3];
    let bx = bxStart;
    c.fillStyle = "#1A1511";
    barPattern.forEach((bw, idx) => {
      c.fillRect(bx, ty + 322, bw, 76);
      bx += bw + (idx % 2 === 0 ? 4 : 3);
    });

    c.fillStyle = "#6D5F4D";
    c.font = '500 14px "JetBrains Mono", monospace';
    c.fillText("20·12·2026·1930", stubMid, ty + 422);

    // Tilted Rubber Stamp
    c.save();
    c.translate(perfX - 150, ty + 188);
    c.rotate(-0.18);
    const stampColor =
      entry.status === "in" ? "#D64531" : entry.status === "maybe" ? "#9E6A15" : "#5F584F";
    c.strokeStyle = stampColor;
    c.lineWidth = 4;
    drawRoundRect(c, -108, -42, 216, 84, 12);
    c.stroke();
    c.lineWidth = 1.5;
    drawRoundRect(c, -100, -34, 200, 68, 8);
    c.stroke();

    c.fillStyle = stampColor;
    c.font = '700 32px "JetBrains Mono", monospace';
    c.textAlign = "center";
    c.fillText(meta.stamp, 0, 4);
    c.font = '600 14px "JetBrains Mono", monospace';
    c.fillText(entry.name.toUpperCase().slice(0, 14), 0, 26);
    c.restore();

    // Download file
    const slug = entry.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "guest";
    const link = document.createElement("a");
    link.download = `horroze-placement-pass-${slug}.png`;
    link.href = canvas.toDataURL("image/png");
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast("Stamped pass saved as PNG!");
  }

  $("#download-pass-png-btn")?.addEventListener("click", downloadPassPNG);

  /* --------------------------------------------------------------------------
     Personalize Modal
     -------------------------------------------------------------------------- */
  const modal = $("#personalize-modal");
  const modalBackdrop = $("#modal-backdrop");
  const pForm = $("#personalize-form");

  function openModal() {
    if (!modal) return;
    $("#host-name-input").value = personalization.host;
    $("#company-input").value = personalization.company;
    $("#map-input").value = personalization.map;
    $("#custom-note-input").value = personalization.note;
    modal.classList.remove("hidden");
    $("#host-name-input")?.focus();
  }

  function closeModal() {
    modal?.classList.add("hidden");
  }

  $("#open-personalize-btn")?.addEventListener("click", openModal);
  $("#footer-personalize-btn")?.addEventListener("click", openModal);
  $("#close-personalize-btn")?.addEventListener("click", closeModal);
  modalBackdrop?.addEventListener("click", closeModal);

  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && modal && !modal.classList.contains("hidden")) {
      closeModal();
    }
  });

  pForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    personalization = {
      host: ($("#host-name-input").value || "").trim().slice(0, 36),
      company: ($("#company-input").value || "").trim().slice(0, 55),
      map: ($("#map-input").value || "").trim().slice(0, 200),
      note: ($("#custom-note-input").value || "").trim().slice(0, 180),
    };
    const nextUrl = buildShareUrl();
    try {
      window.history.replaceState({}, "", nextUrl);
    } catch {
      // Ignore on file:// origins that restrict replaceState
    }
    applyPersonalization();
    closeModal();
    copyText(nextUrl, "Personalized! Share link copied.");
  });

  $("#reset-personalize-btn")?.addEventListener("click", () => {
    personalization = { host: "", company: "", map: "", note: "" };
    const clean = new URL(window.location.href);
    clean.search = "";
    try {
      window.history.replaceState({}, "", clean.toString());
    } catch {
      // Ignore on file:// origins
    }
    applyPersonalization();
    closeModal();
    showToast("Invite reset to default.");
  });

  /* --------------------------------------------------------------------------
     Initialize
     -------------------------------------------------------------------------- */
  readUrlPersonalization();
  applyPersonalization();
  if (myRsvp) {
    applyHeroStamp(myRsvp);
    showConfirmedMemo(myRsvp);
  }
  renderCrew();
})();
