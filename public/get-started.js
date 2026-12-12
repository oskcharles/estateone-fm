// www.neivio.com/get-started: managing agents and MCSTs start a Neivio trial here (neivio.app is for residents).
// 1) Confirm the email through WorkOS (Google or an emailed code). WorkOS sends the browser back here with ?code=&state=.
// 2) Swap the code for a Neivio session (POST /auth/workos on the Neivio API), kept in this tab only.
// 3) Send the details (POST /signup). The API accepts trial sign-ups only from this site.
(() => {
  const API = "https://api.neivio.app";
  const APP = "https://neivio.app";
  const KEY = "nv.gs";                     // sessionStorage: { state } during sign-in, then { token, email }
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const box = $("#gs");
  const err = $("[data-err]", box);
  const store = {
    get: () => { try { return JSON.parse(sessionStorage.getItem(KEY) || "{}"); } catch { return {}; } },
    set: (v) => { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } },
  };
  const show = (step) => { $(".gs-loading", box).hidden = true; $$("[data-step]", box).forEach((el) => { el.hidden = el.dataset.step !== step; }); };
  const fail = (m) => { err.textContent = m || ""; };
  async function call(path, { body, token } = {}) {
    const r = await fetch(API + path, {
      method: body ? "POST" : "GET",
      headers: { ...(body ? { "content-type": "application/json" } : {}), ...(token ? { authorization: `Bearer ${token}` } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(data.error || "Something went wrong. Please try again.");
    return data;
  }
  const PROVIDERS = {
    google: { id: "GoogleOAuth", label: "Google", icon: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>' },
    microsoft: { id: "MicrosoftOAuth", label: "Microsoft", icon: '<svg viewBox="0 0 21 21" width="18" height="18" aria-hidden="true"><path fill="#F25022" d="M1 1h9v9H1z"/><path fill="#7FBA00" d="M11 1h9v9h-9z"/><path fill="#00A4EF" d="M1 11h9v9H1z"/><path fill="#FFB900" d="M11 11h9v9h-9z"/></svg>' },
  };

  let info = null;
  function startWorkOS(provider, email) {
    const state = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, "0")).join("");
    store.set({ state });
    const q = new URLSearchParams({ response_type: "code", provider, client_id: info.workos_client_id, redirect_uri: location.origin + "/get-started", state, screen_hint: "sign-up" });
    if (email) q.set("login_hint", email);
    location.assign(`https://api.workos.com/user_management/authorize?${q}`);
  }

  function signInStep() {
    const list = $(".gs-providers", box);
    list.innerHTML = "";
    for (const p of info.sign_in_providers || []) {
      const v = PROVIDERS[p]; if (!v) continue;
      const b = document.createElement("button");
      b.type = "button"; b.className = "gs-provider"; b.innerHTML = `${v.icon}<span>Continue with ${v.label}</span>`;
      b.addEventListener("click", () => startWorkOS(v.id, $("#gs-email input").value.trim()));
      list.appendChild(b);
    }
    $(".gs-or", box).hidden = !list.children.length;
    show("signin");
  }

  function done(title, text, open) {
    $("[data-done-title]", box).textContent = title;
    $("[data-done-text]", box).textContent = text;
    $("[data-open]", box).hidden = !open;
    const sup = $("[data-support]", box);
    if (info.support_email) { sup.hidden = false; sup.textContent = `Questions? Write to ${info.support_email}.`; }
    show("done");
  }

  async function signedIn(s) {
    $("[data-email]", box).textContent = s.email;
    const mine = await call("/signup/mine", { token: s.token }).catch(() => ({ signup: null }));
    const me = await call("/auth/me", { token: s.token }).catch(() => ({ memberships: [] }));
    const sg = mine.signup;
    if (sg && sg.status === "pending") return done("Thanks, we've got it", `We're checking the details for ${sg.condo_name}. We'll email ${s.email} when your trial is ready, usually within one working day.`);
    if (me.memberships && me.memberships.length && (!sg || sg.status !== "rejected"))
      return done("You already have Neivio", `${s.email} already has access. Sign in at neivio.app.`, true);
    if (sg && sg.status === "rejected") fail(`Your last sign-up for ${sg.condo_name} wasn't approved.${sg.reject_reason ? ` Reason: ${sg.reject_reason}.` : ""} You can send new details.`);
    show("details");
  }

  // The company field: required for a managing agent, optional (defaults to "<condo> MCST") when self-managed.
  const form = $("#gs-form");
  const selfManaged = form.elements.self_managed;
  const syncCompany = () => {
    $("[data-company-label]", form).textContent = selfManaged.checked ? "Name on the account" : "Managing agent company";
    form.elements.company.required = !selfManaged.checked;
    form.elements.company.placeholder = selfManaged.checked ? `${form.elements.condo_name.value.trim() || "Condo"} MCST` : "e.g. ABC Property Management Pte Ltd";
  };
  selfManaged.addEventListener("change", syncCompany);
  form.elements.condo_name.addEventListener("input", syncCompany);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    const msg = $("[data-msg]", form);
    msg.textContent = ""; fail("");
    $$("input, select", form).forEach((el) => el.classList.add("touched"));
    if (!form.checkValidity()) { msg.textContent = "Please fill in the highlighted fields."; return; }
    const f = form.elements, s = store.get();
    const company = f.self_managed.checked && !f.company.value.trim() ? `${f.condo_name.value.trim()} MCST` : f.company.value.trim();
    const body = {
      full_name: f.full_name.value.trim(), mobile: f.mobile.value, job_role: f.job_role.value, self_managed: f.self_managed.checked, company,
      uen: f.uen.value.trim() || null, condo_name: f.condo_name.value.trim(), mcst_no: f.mcst_no.value.trim() || null, unit_band: f.unit_band.value,
      postal_code: f.postal_code.value.trim() || null, heard_from: f.heard_from.value.trim() || null, consent: f.consent.checked,
    };
    const btn = $("button[type=submit]", form); btn.disabled = true;
    try {
      const r = await call("/signup", { body, token: s.token });
      if (r.status === "approved") done("Your trial is ready", `Sign in at neivio.app with ${s.email} to set up ${body.condo_name}.`, true);
      else done("Thanks, we've got it", `We're checking the details for ${body.condo_name}. We'll email ${s.email} when your trial is ready, usually within one working day.`);
    } catch (x) { msg.textContent = x.message; }
    finally { btn.disabled = false; }
  });

  $("#gs-email").addEventListener("submit", (e) => { e.preventDefault(); startWorkOS("authkit", e.target.elements.email.value.trim()); });
  $("[data-signout]", box).addEventListener("click", () => { store.set({}); signInStep(); });

  (async () => {
    try { info = await call("/signup/info"); }
    catch { $(".gs-loading", box).textContent = "Can't reach Neivio right now. Please refresh in a moment."; return; }
    $$("[data-days]").forEach((el) => { el.textContent = info.trial_days || 30; });
    if (!info.workos_client_id) { $(".gs-loading", box).textContent = "Sign-up is closed for the moment. Please use the cost review form on our home page."; return; }
    const q = new URLSearchParams(location.search);
    const saved = store.get();
    if (q.get("code") || q.get("error")) {
      history.replaceState(null, "", "/get-started");
      if (q.get("error")) { fail(q.get("error_description") || "Sign-in was cancelled."); return signInStep(); }
      if (!saved.state || q.get("state") !== saved.state) { fail("This sign-in link has expired. Please try again."); return signInStep(); }
      try {
        const r = await call("/auth/workos", { body: { code: q.get("code") } });
        const s = { token: r.token, email: r.email };
        store.set(s);
        return await signedIn(s);
      } catch (x) { fail(x.message); return signInStep(); }
    }
    if (saved.token) return signedIn(saved).catch(() => { store.set({}); signInStep(); });
    signInStep();
  })();
})();
