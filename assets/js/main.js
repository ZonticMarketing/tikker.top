const GTM_ID = "GTM-5XX5C5N6";
const CONSENT_KEY = "tikker-consent";
const SCORE_MESSAGES = [
  { max: 0, text: "Kui kõik on korras, on suurepärane." },
  { max: 2, text: "Põhi on olemas, paar pisiasja tasub korda teha." },
  { max: 4, text: "Siin on juba kasvuruumi." },
  { max: Infinity, text: "Sul on siit palju võita." },
];
const STATUS_TEXT = {
  sending: "Saadame…",
  success: "Aitäh! Vastame 24 tunni jooksul.",
  failure: "Saatmine ebaõnnestus. Kirjuta palun hei@tikker.top.",
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

window.dataLayer = window.dataLayer || [];
function gtag() {
  window.dataLayer.push(arguments);
}
gtag("consent", "default", {
  analytics_storage: "denied",
  ad_storage: "denied",
  ad_user_data: "denied",
  ad_personalization: "denied",
});

function readConsent() {
  try {
    return JSON.parse(localStorage.getItem(CONSENT_KEY));
  } catch {
    return null;
  }
}

function storeConsent(value) {
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify(value));
  } catch {
    return;
  }
}

function loadTagManager() {
  if (window.tagManagerLoaded) return;
  window.tagManagerLoaded = true;
  window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
  document.head.append(script);
}

function applyConsent(analytics) {
  gtag("consent", "update", {
    analytics_storage: analytics ? "granted" : "denied",
  });
  if (analytics) loadTagManager();
}

function initConsent() {
  const banner = $("#consent");
  const statsBox = $("#consent-stats");
  if (!banner) return;

  const decide = (analytics) => {
    storeConsent({ analytics, date: new Date().toISOString() });
    applyConsent(analytics);
    banner.hidden = true;
  };

  const saved = readConsent();
  if (saved) applyConsent(Boolean(saved.analytics));
  else banner.hidden = false;

  $("[data-consent='accept']").addEventListener("click", () => decide(true));
  $("[data-consent='reject']").addEventListener("click", () => decide(false));
  $("[data-consent='save']").addEventListener("click", () =>
    decide(statsBox.checked),
  );
  $$("[data-consent-open]").forEach((button) =>
    button.addEventListener("click", () => {
      statsBox.checked = Boolean(readConsent()?.analytics);
      banner.hidden = false;
    }),
  );
}

function initChecklist() {
  const inputs = $$(".checklist input");
  const meter = $(".meter");
  if (!meter) return;
  const output = $("#score");
  const message = $(".meter__message");
  const issues = $("#issues");

  const update = () => {
    const checked = inputs.filter((input) => input.checked);
    const score = checked.length;
    meter.style.setProperty("--score", score);
    output.textContent = score;
    message.textContent = SCORE_MESSAGES.find(({ max }) => score <= max).text;
    issues.value = checked
      .map((input) => input.parentElement.textContent.trim())
      .join("; ");
  };

  inputs.forEach((input) => input.addEventListener("change", update));
  update();
}

async function sendForm(form) {
  const response = await fetch(form.action, {
    method: "POST",
    body: new FormData(form),
    headers: { Accept: "application/json" },
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
}

function initForms() {
  $$("form[data-form]").forEach((form) => {
    const status = $(".form-status", form);
    const submit = $("[type='submit']", form);

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      submit.disabled = true;
      status.hidden = false;
      status.textContent = STATUS_TEXT.sending;
      try {
        await sendForm(form);
        form.reset();
        status.textContent = STATUS_TEXT.success;
      } catch {
        status.textContent = STATUS_TEXT.failure;
      } finally {
        submit.disabled = false;
      }
    });
  });
}

function initOrderDialog() {
  const dialog = $("#order");
  if (!dialog) return;
  const planField = $("#order-plan");
  const planName = $("#order-plan-name");

  $$("[data-plan]").forEach((button) =>
    button.addEventListener("click", () => {
      planField.value = button.dataset.plan;
      planName.textContent = button.dataset.plan;
      dialog.showModal();
    }),
  );
  $("[data-close]", dialog).addEventListener("click", () => dialog.close());
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
}

initConsent();
initChecklist();
initForms();
initOrderDialog();
