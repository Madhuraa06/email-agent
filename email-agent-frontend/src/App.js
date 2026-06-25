import React, { useEffect, useMemo, useState } from "react";
import ClipLoader from "react-spinners/ClipLoader";
import { ToastContainer, toast } from "react-toastify";
import LoadingBar from "react-top-loading-bar";
import Navbar from "./components/Navbar";
import {
  fetchInbox,
  getBackendUrl,
  getGmailAuthUrl,
  confirmReply,
  sendGmailEmail,
  sendReply,
  sendRequest,
  sendSmtpEmail,
  summariseEmail,
} from "./services/api";
import "react-toastify/dist/ReactToastify.css";
import "./styles/App.css";

const SECTIONS = [
  { id: "overview", label: "Overview", helper: "At a glance" },
  { id: "agent", label: "Agent Studio", helper: "Draft & tone" },
  { id: "inbox", label: "Inbox", helper: "Live Gmail view" },
  { id: "send", label: "Send", helper: "Gmail API or SMTP" },
  { id: "history", label: "History", helper: "Local activity log" },
];

const DEFAULT_AGENT = {
  request: "Write a concise follow-up to the client asking for the latest timeline update.",
  taskType: "draft",
  tone: "formal",
  recipients: "manager@example.com",
};

const DEFAULT_GMAIL_SEND = {
  to: "",
  subject: "",
  body: "",
};

const DEFAULT_SMTP_SEND = {
  sender: "",
  password: "",
  to: "",
  subject: "",
  body: "",
};

function getPageFromHash() {
  const hash = window.location.hash.replace(/^#\/?/, "");
  return SECTIONS.some((section) => section.id === hash) ? hash : "overview";
}

function formatTimestamp(date = new Date()) {
  return new Intl.DateTimeFormat("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function App() {
  const [currentPage, setCurrentPage] = useState(getPageFromHash());
  const [progress, setProgress] = useState(0);
  const [unreadCount, setUnreadCount] = useState(0);
  const [inboxLoading, setInboxLoading] = useState(false);
  const [agentLoading, setAgentLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);
  const [replyLoading, setReplyLoading] = useState(false);
  const [summaryLoading, setSummaryLoading] = useState(false);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [inboxError, setInboxError] = useState("");
  const [inbox, setInbox] = useState([]);
  const [selectedMessageId, setSelectedMessageId] = useState("");
  const [replyIntent, setReplyIntent] = useState("reply politely");
  const [replyDraft, setReplyDraft] = useState(null);
  const [summary, setSummary] = useState("");
  const [tasksResult, setTasksResult] = useState("");
  const [history, setHistory] = useState([]);
  const [agentForm, setAgentForm] = useState(DEFAULT_AGENT);
  const [agentResult, setAgentResult] = useState(null);
  const [gmailSendForm, setGmailSendForm] = useState(DEFAULT_GMAIL_SEND);
  const [gmailSendResult, setGmailSendResult] = useState(null);
  const [smtpForm, setSmtpForm] = useState(DEFAULT_SMTP_SEND);
  const [smtpResult, setSmtpResult] = useState(null);
  const backendUrl = useMemo(() => getBackendUrl(), []);

  const selectedMessage = useMemo(
    () => inbox.find((message) => message.id === selectedMessageId) || inbox[0] || null,
    [inbox, selectedMessageId]
  );

  useEffect(() => {
    const handleHashChange = () => setCurrentPage(getPageFromHash());
    window.addEventListener("hashchange", handleHashChange);
    if (!window.location.hash) {
      window.location.hash = "#/overview";
    }
    return () => window.removeEventListener("hashchange", handleHashChange);
  }, []);

  useEffect(() => {
    const storedHistory = JSON.parse(localStorage.getItem("emailHistory") || "[]");
    setHistory(Array.isArray(storedHistory) ? storedHistory.reverse() : []);
  }, []);

  useEffect(() => {
    const loadInbox = async () => {
      setInboxLoading(true);
      setInboxError("");
      try {
        const data = await fetchInbox(10);
        const messages = Array.isArray(data.inbox) ? data.inbox : [];
        setInbox(messages);
        setUnreadCount(messages.length);
        setSelectedMessageId((current) => {
          if (current && messages.some((message) => message.id === current)) {
            return current;
          }
          return messages[0]?.id || "";
        });
      } catch (error) {
        setInbox([]);
        setUnreadCount(0);
        setSelectedMessageId("");
        setInboxError(error.message || "Unable to load inbox.");
      } finally {
        setInboxLoading(false);
      }
    };

    loadInbox();
    const interval = setInterval(loadInbox, 30000);
    return () => clearInterval(interval);
  }, []);

  const navigateTo = (page) => {
    window.location.hash = page === "overview" ? "#/overview" : `#/${page}`;
    setCurrentPage(page);
  };

  const persistHistory = (entry) => {
    setHistory((prev) => {
      const next = [entry, ...prev].slice(0, 50);
      localStorage.setItem("emailHistory", JSON.stringify(next.slice().reverse()));
      return next;
    });
  };

  const refreshInbox = async () => {
    setInboxLoading(true);
    setInboxError("");
    try {
      const data = await fetchInbox(10);
      const messages = Array.isArray(data.inbox) ? data.inbox : [];
      setInbox(messages);
      setUnreadCount(messages.length);
      setSelectedMessageId((current) => {
        if (current && messages.some((message) => message.id === current)) {
          return current;
        }
        return messages[0]?.id || "";
      });
      toast.success("Inbox refreshed");
    } catch (error) {
      setInboxError(error.message || "Unable to refresh inbox.");
      toast.error(error.message || "Unable to refresh inbox.");
    } finally {
      setInboxLoading(false);
    }
  };

  const handleAgentSubmit = async (event) => {
    event.preventDefault();
    setAgentLoading(true);
    setProgress(25);
    try {
      const payload = {
        request: agentForm.request,
        task_type: agentForm.taskType,
        tone: agentForm.tone,
        recipients: agentForm.recipients
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean),
      };
      const result = await sendRequest(payload);
      setAgentResult(result);
      persistHistory({
        taskType: payload.task_type,
        subject: result.subject || "Generated email",
        body: result.body || payload.request,
        status: result.send_status || "Completed",
        timestamp: formatTimestamp(),
      });
      setProgress(100);
      toast.success("Agent task completed");
    } catch (error) {
      toast.error(error.message || "Unable to complete agent task.");
    } finally {
      setAgentLoading(false);
      setTimeout(() => setProgress(0), 500);
    }
  };

  const handleGmailSend = async (event) => {
    event.preventDefault();
    setSendLoading(true);
    try {
      const result = await sendGmailEmail(gmailSendForm);
      setGmailSendResult(result);
      persistHistory({
        taskType: "gmail-send",
        subject: gmailSendForm.subject || "Sent message",
        body: gmailSendForm.body,
        status: result.message || "Sent",
        timestamp: formatTimestamp(),
      });
      toast.success("Email sent through Gmail API");
    } catch (error) {
      toast.error(error.message || "Unable to send Gmail email.");
    } finally {
      setSendLoading(false);
    }
  };

  const handleSmtpSend = async (event) => {
    event.preventDefault();
    setSendLoading(true);
    try {
      const result = await sendSmtpEmail(smtpForm);
      setSmtpResult(result);
      persistHistory({
        taskType: "smtp-send",
        subject: smtpForm.subject || "Sent message",
        body: smtpForm.body,
        status: result.message || "Sent",
        timestamp: formatTimestamp(),
      });
      toast.success("Email sent through SMTP");
    } catch (error) {
      toast.error(error.message || "Unable to send SMTP email.");
    } finally {
      setSendLoading(false);
    }
  };

  const handleReply = async () => {
    if (!selectedMessage) {
      toast.error("Select an email first.");
      return;
    }

    setReplyLoading(true);
    try {
      const result = await sendReply(selectedMessage.id, replyIntent);
      setReplyDraft({
        messageId: selectedMessage.id,
        intent: replyIntent,
        subject: result.subject || `Re: ${selectedMessage.subject || "Email"}`,
        body: result.body || "",
      });
      persistHistory({
        taskType: "reply-draft",
        subject: result.subject || `Re: ${selectedMessage.subject || "email"}`,
        body: result.body || "",
        status: result.message || "Draft generated",
        timestamp: formatTimestamp(),
      });
      toast.success("Reply draft generated");
    } catch (error) {
      toast.error(error.message || "Unable to generate reply draft.");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleConfirmReply = async () => {
    if (!replyDraft || !selectedMessage) {
      toast.error("Generate a reply draft first.");
      return;
    }

    setReplyLoading(true);
    try {
      const result = await confirmReply(replyDraft.messageId, replyDraft.intent);
      persistHistory({
        taskType: "reply",
        subject: result.subject || replyDraft.subject,
        body: result.body || replyDraft.body,
        status: result.message || "Reply sent",
        timestamp: formatTimestamp(),
      });
      setReplyDraft(null);
      toast.success("Reply sent");
    } catch (error) {
      toast.error(error.message || "Unable to send reply.");
    } finally {
      setReplyLoading(false);
    }
  };

  const handleSummarise = async () => {
    if (!selectedMessage) {
      toast.error("Select an email first.");
      return;
    }

    setSummaryLoading(true);
    try {
      const result = await summariseEmail(selectedMessage.id);
      setSummary(result.summary || "");
      persistHistory({
        taskType: "summarize",
        subject: `Summary of ${selectedMessage.subject || "email"}`,
        body: result.summary || "",
        status: "Summary generated",
        timestamp: formatTimestamp(),
      });
      toast.success("Summary generated");
    } catch (error) {
      toast.error(error.message || "Unable to summarise email.");
    } finally {
      setSummaryLoading(false);
    }
  };

  const handleExtractTasks = async () => {
    if (!selectedMessage) {
      toast.error("Select an email first.");
      return;
    }

    setTasksLoading(true);
    setTasksResult("");
    try {
      const result = await sendRequest({
        request: `Extract tasks and deadlines from this email.\n\nSubject: ${selectedMessage.subject || "No subject"}\nFrom: ${selectedMessage.from || "Unknown sender"}\nSnippet: ${selectedMessage.snippet || "No snippet available."}`,
        task_type: "tasks",
        tone: "formal",
        recipients: [],
      });

      const body = result.body || "";
      setTasksResult(body);
      persistHistory({
        taskType: "tasks",
        subject: `Tasks from ${selectedMessage.subject || "email"}`,
        body,
        status: "Tasks extracted",
        timestamp: formatTimestamp(),
      });
      toast.success("Tasks extracted");
    } catch (error) {
      toast.error(error.message || "Unable to extract tasks.");
    } finally {
      setTasksLoading(false);
    }
  };

  const overviewStats = [
    { label: "Unread", value: unreadCount, hint: "Live Gmail messages" },
    { label: "History", value: history.length, hint: "Saved actions" },
    { label: "Sections", value: SECTIONS.length, hint: "Workspace areas" },
  ];

  const connectGmail = () => {
    window.open(getGmailAuthUrl(), "_blank", "noopener,noreferrer");
  };

  return (
    <div className="app-shell">
      <Navbar
        sections={SECTIONS}
        currentPage={currentPage}
        onNavigate={navigateTo}
        unreadCount={unreadCount}
        onConnectGmail={connectGmail}
      />

      <main className="app-main">
        {currentPage === "overview" && (
          <section className="hero-panel">
            <div className="hero-copy">
              <div className="eyebrow">AI-assisted email workspace</div>
              <h1>AI-Powered Email Automation System</h1>
              <p>
                Everything is surfaced here as a clear, professional workspace with live inbox access, send flows,
                and a running activity history.
              </p>
              <div className="hero-actions">
                <button className="primary-btn" onClick={() => navigateTo("agent")}> 
                  Open Agent Studio
                </button>
                <button className="secondary-btn" onClick={() => navigateTo("inbox")}> 
                  Review Inbox
                </button>
              </div>
            </div>

            <div className="hero-side">
              {overviewStats.map((stat) => (
                <article key={stat.label} className="stat-card">
                  <span>{stat.label}</span>
                  <strong>{stat.value}</strong>
                  <small>{stat.hint}</small>
                </article>
              ))}
            </div>
          </section>
        )}

        {currentPage === "agent" && (
          <section className="workspace-grid">
            <div className="panel panel-span">
              <div className="panel-header">
                <div>
                  <h2>Agent Studio</h2>
                  <p>Send one request and let the graph build the email response for you.</p>
                </div>
                <button className="ghost-btn" onClick={() => navigateTo("history")}>
                  View History
                </button>
              </div>

              <form className="stack" onSubmit={handleAgentSubmit}>
                <label className="field">
                  <span>Request</span>
                  <textarea
                    rows="6"
                    value={agentForm.request}
                    onChange={(e) => setAgentForm({ ...agentForm, request: e.target.value })}
                    placeholder="Describe the email you want the agent to create..."
                  />
                </label>

                <div className="form-row">
                  <label className="field">
                    <span>Task Type</span>
                    <select
                      value={agentForm.taskType}
                      onChange={(e) => setAgentForm({ ...agentForm, taskType: e.target.value })}
                    >
                      <option value="draft">Draft</option>
                      <option value="tone">Improve Tone</option>
                    </select>
                  </label>

                  <label className="field">
                    <span>Tone</span>
                    <select
                      value={agentForm.tone}
                      onChange={(e) => setAgentForm({ ...agentForm, tone: e.target.value })}
                    >
                      <option value="formal">Formal</option>
                      <option value="friendly">Friendly</option>
                      <option value="concise">Concise</option>
                      <option value="persuasive">Persuasive</option>
                    </select>
                  </label>
                </div>

                <label className="field">
                  <span>Recipients</span>
                  <input
                    type="text"
                    value={agentForm.recipients}
                    onChange={(e) => setAgentForm({ ...agentForm, recipients: e.target.value })}
                    placeholder="manager@example.com, team@example.com"
                  />
                </label>

                <button className="primary-btn" type="submit" disabled={agentLoading}>
                  {agentLoading ? <ClipLoader size={18} color="#fff" /> : "Generate"}
                </button>
              </form>
            </div>

            <div className="panel">
              <div className="panel-header">
                <div>
                  <h3>Result</h3>
                  <p>The response appears here in a readable, copy-friendly layout.</p>
                </div>
              </div>

              {agentResult ? (
                <div className="result-card">
                  <div className="result-meta">
                    <span>{agentResult.send_status || "Completed"}</span>
                    <strong>{agentResult.subject || "Generated email"}</strong>
                  </div>
                  <p className="result-body" style={{ whiteSpace: "pre-line" }}>
                    {agentResult.body}
                  </p>
                </div>
              ) : (
                <div className="empty-state">Your generated email will appear here after the first run.</div>
              )}
            </div>
          </section>
        )}

        {currentPage === "inbox" && (
          <section className="workspace-grid inbox-layout">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Inbox</h2>
                  <p>Live Gmail inbox backed by the authenticated Gmail reader.</p>
                </div>
                <button className="ghost-btn" onClick={refreshInbox} disabled={inboxLoading}>
                  {inboxLoading ? "Refreshing..." : "Refresh"}
                </button>
              </div>

              {inboxError ? <div className="notice error">{inboxError}</div> : null}

              <div className="message-list">
                {inboxLoading && inbox.length === 0 ? (
                  <div className="empty-state">Loading inbox...</div>
                ) : inbox.length === 0 ? (
                  <div className="empty-state">No messages available right now.</div>
                ) : (
                  inbox.map((message) => (
                    <button
                      key={message.id}
                      type="button"
                      className={`message-item ${selectedMessageId === message.id ? "active" : ""}`}
                      onClick={() => {
                        setSelectedMessageId(message.id);
                        setSummary("");
                        setTasksResult("");
                      }}
                    >
                      <div className="message-top">
                        <strong>{message.subject || "(No subject)"}</strong>
                        <span>{message.from || "Unknown sender"}</span>
                      </div>
                      <p>{message.snippet || "No preview available."}</p>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="panel panel-compact">
              <div className="panel-header">
                <div>
                  <h3>Selected Email</h3>
                  <p>Reply or summarise the message without leaving the page.</p>
                </div>
              </div>

              {selectedMessage ? (
                <div className="stack">
                  <div className="email-detail">
                    <strong>{selectedMessage.subject || "No subject"}</strong>
                    <span>{selectedMessage.from || "Unknown sender"}</span>
                    <p>{selectedMessage.snippet || "No snippet available."}</p>
                  </div>

                  <label className="field">
                    <span>Reply intent</span>
                    <textarea
                      rows="4"
                      value={replyIntent}
                      onChange={(e) => setReplyIntent(e.target.value)}
                      placeholder="e.g. reply politely, acknowledge the update, ask for a timeline"
                    />
                  </label>

                  <div className="button-row">
                    <button className="primary-btn" onClick={handleReply} disabled={replyLoading}>
                      {replyLoading ? <ClipLoader size={18} color="#fff" /> : "Generate Reply Draft"}
                    </button>
                    <button className="secondary-btn" onClick={handleConfirmReply} disabled={replyLoading || !replyDraft}>
                      {replyLoading ? <ClipLoader size={18} color="#fff" /> : "Confirm & Send"}
                    </button>
                    <button className="secondary-btn" onClick={handleSummarise} disabled={summaryLoading}>
                      {summaryLoading ? <ClipLoader size={18} color="#fff" /> : "Summarise"}
                    </button>
                    <button className="secondary-btn" onClick={handleExtractTasks} disabled={tasksLoading}>
                      {tasksLoading ? <ClipLoader size={18} color="#fff" /> : "Extract Tasks"}
                    </button>
                  </div>

                  {replyDraft ? (
                    <div className="result-card">
                      <div className="result-meta">
                        <span>Reply Draft</span>
                        <strong>{replyDraft.subject}</strong>
                      </div>
                      <p className="result-body" style={{ whiteSpace: "pre-line" }}>
                        {replyDraft.body}
                      </p>
                    </div>
                  ) : null}

                  {summary ? (
                    <div className="result-card">
                      <div className="result-meta">
                        <span>Summary</span>
                      </div>
                      <p className="result-body" style={{ whiteSpace: "pre-line" }}>
                        {summary}
                      </p>
                    </div>
                  ) : null}

                  {tasksResult ? (
                    <div className="result-card">
                      <div className="result-meta">
                        <span>Tasks</span>
                      </div>
                      <p className="result-body" style={{ whiteSpace: "pre-line" }}>
                        {tasksResult}
                      </p>
                    </div>
                  ) : null}
                </div>
              ) : (
                <div className="empty-state">Pick a message from the inbox to reveal reply, summary, and task actions.</div>
              )}
            </div>
          </section>
        )}

        {currentPage === "send" && (
          <section className="workspace-grid send-grid">
            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>Gmail API Send</h2>
                  <p>Send a message through the authenticated Gmail route.</p>
                </div>
              </div>

              <form className="stack" onSubmit={handleGmailSend}>
                <label className="field">
                  <span>To</span>
                  <input
                    type="email"
                    value={gmailSendForm.to}
                    onChange={(e) => setGmailSendForm({ ...gmailSendForm, to: e.target.value })}
                    placeholder="recipient@example.com"
                  />
                </label>

                <label className="field">
                  <span>Subject</span>
                  <input
                    type="text"
                    value={gmailSendForm.subject}
                    onChange={(e) => setGmailSendForm({ ...gmailSendForm, subject: e.target.value })}
                    placeholder="Subject line"
                  />
                </label>

                <label className="field">
                  <span>Body</span>
                  <textarea
                    rows="7"
                    value={gmailSendForm.body}
                    onChange={(e) => setGmailSendForm({ ...gmailSendForm, body: e.target.value })}
                    placeholder="Email body..."
                  />
                </label>

                <button className="primary-btn" type="submit" disabled={sendLoading}>
                  {sendLoading ? <ClipLoader size={18} color="#fff" /> : "Send via Gmail"}
                </button>
              </form>

              {gmailSendResult ? <div className="notice success">{gmailSendResult.message || "Email sent."}</div> : null}
            </div>

            <div className="panel">
              <div className="panel-header">
                <div>
                  <h2>SMTP Send</h2>
                  <p>Fallback send flow for users who prefer SMTP/app-password delivery.</p>
                </div>
              </div>

              <form className="stack" onSubmit={handleSmtpSend}>
                <div className="form-row">
                  <label className="field">
                    <span>Sender</span>
                    <input
                      type="email"
                      value={smtpForm.sender}
                      onChange={(e) => setSmtpForm({ ...smtpForm, sender: e.target.value })}
                      placeholder="yourname@gmail.com"
                    />
                  </label>

                  <label className="field">
                    <span>Password / App Password</span>
                    <input
                      type="password"
                      value={smtpForm.password}
                      onChange={(e) => setSmtpForm({ ...smtpForm, password: e.target.value })}
                      placeholder="App password"
                    />
                  </label>
                </div>

                <label className="field">
                  <span>To</span>
                  <input
                    type="email"
                    value={smtpForm.to}
                    onChange={(e) => setSmtpForm({ ...smtpForm, to: e.target.value })}
                    placeholder="recipient@example.com"
                  />
                </label>

                <label className="field">
                  <span>Subject</span>
                  <input
                    type="text"
                    value={smtpForm.subject}
                    onChange={(e) => setSmtpForm({ ...smtpForm, subject: e.target.value })}
                    placeholder="Subject line"
                  />
                </label>

                <label className="field">
                  <span>Body</span>
                  <textarea
                    rows="7"
                    value={smtpForm.body}
                    onChange={(e) => setSmtpForm({ ...smtpForm, body: e.target.value })}
                    placeholder="Email body..."
                  />
                </label>

                <button className="primary-btn" type="submit" disabled={sendLoading}>
                  {sendLoading ? <ClipLoader size={18} color="#fff" /> : "Send via SMTP"}
                </button>
              </form>

              {smtpResult ? <div className="notice success">{smtpResult.message || "Email sent."}</div> : null}
            </div>
          </section>
        )}

        {currentPage === "history" && (
          <section className="panel">
            <div className="panel-header">
              <div>
                <h2>History</h2>
                <p>Everything stored locally from agent runs, replies, summaries, and send operations.</p>
              </div>
            </div>

            {history.length === 0 ? (
              <div className="empty-state">No history yet. Run an action to populate this log.</div>
            ) : (
              <div className="history-grid">
                {history.map((item, index) => (
                  <article key={`${item.timestamp}-${index}`} className="history-card">
                    <div className="history-top">
                      <span>{item.taskType}</span>
                      <small>{item.timestamp}</small>
                    </div>
                    <h3>{item.subject}</h3>
                    <p style={{ whiteSpace: "pre-line" }}>{item.body}</p>
                    <footer>{item.status}</footer>
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

      </main>

      <ToastContainer position="top-right" autoClose={2500} theme="colored" />
    </div>
  );
}

export default App;
