const BACKEND_URL = (process.env.REACT_APP_BACKEND_URL || "http://localhost:8000").replace(/\/$/, "");

function endpoint(path) {
  return `${BACKEND_URL}${path}`;
}

function buildQuery(params) {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && `${value}` !== "") {
      search.set(key, value);
    }
  });
  const query = search.toString();
  return query ? `?${query}` : "";
}

async function requestJson(url, options = {}) {
  const response = await fetch(url, options);
  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    const message = payload?.detail || payload?.error || payload || "Request failed";
    throw new Error(typeof message === "string" ? message : "Request failed");
  }

  return payload;
}

export const getBackendUrl = () => BACKEND_URL;
export const getGmailAuthUrl = () => endpoint("/auth/gmail");
export const sendRequest = async (payload) =>
  requestJson(endpoint("/email-agent"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

export const fetchInbox = async (maxResults = 5) =>
  requestJson(endpoint(`/gmail/inbox${buildQuery({ max_results: maxResults })}`));

export const sendReply = async (messageId, body) =>
  requestJson(
    endpoint(`/gmail/reply${buildQuery({ message_id: messageId, intent: body })}`),
    {
      method: "POST",
    }
  );

export const confirmReply = async (messageId, intent) =>
  requestJson(
    endpoint(`/gmail/reply${buildQuery({ message_id: messageId, intent, confirm: true })}`),
    {
      method: "POST",
    }
  );

export const summariseEmail = async (messageId) =>
  requestJson(
    endpoint(`/gmail/summarise${buildQuery({ message_id: messageId })}`),
    {
      method: "POST",
    }
  );

export const sendGmailEmail = async ({ to, subject, body }) =>
  requestJson(
    endpoint(`/gmail/send${buildQuery({ to, subject, body })}`),
    {
      method: "POST",
    }
  );

export const sendSmtpEmail = async ({ sender, password, to, subject, body }) =>
  requestJson(
    endpoint(`/smtp/send${buildQuery({ sender, password, to, subject, body })}`),
    {
      method: "POST",
    }
  );

export const autoSummarise = async () => requestJson(endpoint("/gmail/auto-summarise"));
