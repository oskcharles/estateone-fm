(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];

  $("#yr").textContent = new Date().getFullYear();

  // sticky nav border
  const nav = $(".nav");
  const onScroll = () => nav.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // mobile menu
  const menu = $(".menu");
  const mobile = $("#mobile-nav");
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") === "true";
    menu.setAttribute("aria-expanded", String(!open));
    mobile.hidden = open;
  });
  $$("a", mobile).forEach((a) => a.addEventListener("click", () => {
    menu.setAttribute("aria-expanded", "false");
    mobile.hidden = true;
  }));

  // reveal on scroll
  const io = "IntersectionObserver" in window && new IntersectionObserver((entries) => {
    entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
  }, { threshold: 0.12 });
  if (io) $$(".card, .svc, .steps li, .compare .col, details, .result").forEach((el) => { el.classList.add("reveal"); io.observe(el); });

  // savings estimator: planning range 10–20% of annual spend
  const money = (n) => "$" + Math.round(n).toLocaleString("en-SG");
  const round = (n, to) => Math.round(n / to) * to;
  const spend = $("#spend"), units = $("#units");
  if (spend && units) {
  const calc = () => {
    const s = +spend.value, u = +units.value;
    $("#spend-out").textContent = money(s);
    $("#units-out").textContent = u.toLocaleString("en-SG");
    const lo = round(s * 0.10, 1000), hi = round(s * 0.20, 1000);
    $("#save-range").textContent = `${money(lo)} – ${money(hi)}`;
    $("#save-unit").textContent = `About ${money(round(lo / u, 10))} – ${money(round(hi / u, 10))} per unit per year`;
  };
  spend.addEventListener("input", calc);
  units.addEventListener("input", calc);
  calc();
  }

  // lead form
  const form = $("#lead");
  if (!form) return;
  const msg = $(".form-msg", form);
  const say = (text, cls) => { msg.textContent = text; msg.className = "form-msg " + (cls || ""); };
  form.addEventListener("submit", async (ev) => {
    ev.preventDefault();
    $$("input, select", form).forEach((el) => el.classList.add("touched"));
    if (!form.checkValidity()) {
      const bad = $(":invalid", form);
      say(bad && bad.name === "consent" ? "Please tick the consent box." : "Please fill in your name, role and a valid email.", "err");
      bad && bad.focus();
      return;
    }
    const btn = $("button[type=submit]", form);
    btn.disabled = true; btn.textContent = "Sending…"; say("");
    const data = Object.fromEntries(new FormData(form));
    data.consent = !!data.consent;
    data.page = location.href;
    try {
      const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(j.error || "Something went wrong.");
      form.reset();
      $$(".touched", form).forEach((el) => el.classList.remove("touched"));
      say("Thanks. We've got your request and will reply within one working day.", "ok");
      btn.textContent = "Sent";
    } catch (e) {
      say(e.message + " Please try again in a moment.", "err");
      btn.disabled = false; btn.textContent = "Request my free cost review";
    }
  });
})();
