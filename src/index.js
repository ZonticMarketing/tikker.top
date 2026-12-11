const MAX_LENGTH = 2000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const respond = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });

async function handleForm(request, env) {
  const data = await request.formData();

  if (data.get("veebileht")) return respond({ ok: true });

  const email = String(data.get("email") ?? "").trim();
  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    return respond({ ok: false }, 400);
  }

  const lines = [...data.entries()]
    .filter(([key]) => key !== "veebileht")
    .map(([key, value]) => `${key}: ${String(value).slice(0, MAX_LENGTH)}`);

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: env.MAIL_FROM,
      to: [env.MAIL_TO],
      reply_to: email,
      subject: `Päring tikker.top: ${data.get("pakett") ?? "kontakt"}`,
      text: lines.join("\n"),
    }),
  });

  return respond({ ok: response.ok }, response.ok ? 200 : 502);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (
      request.method === "POST" &&
      (url.pathname === "/api/ulevaade" || url.pathname === "/api/paring")
    ) {
      return handleForm(request, env);
    }
    return env.ASSETS.fetch(request);
  },
};
