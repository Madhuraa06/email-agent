import React, { useEffect, useState } from "react";
import { fetchInbox, sendReply, summariseEmail } from "../services/api";

export default function Inbox() {
  const [messages, setMessages] = useState([]);
  const [selected, setSelected] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [summary, setSummary] = useState("");

  useEffect(() => {
    const loadInbox = () => {
      fetchInbox(5).then((data) => setMessages(data.messages || []));
    };
    loadInbox();

    const interval = setInterval(loadInbox, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, []);

  const handleReply = async () => {
    const res = await sendReply(selected.id, replyText);
    alert(res.message);
  };

  const handleSummarise = async () => {
    const res = await summariseEmail(selected.id);
    setSummary(res.summary);
  };

  return (
    <div style={{ padding: "20px" }}>
      <h2>📩 Gmail Inbox (Live)</h2>
      <ul>
        {messages.map((m) => (
          <li key={m.id} onClick={() => setSelected(m)} style={{ cursor: "pointer", marginBottom: "10px" }}>
            <strong>{m.subject}</strong> — {m.from}
            <p>{m.snippet}</p>
          </li>
        ))}
      </ul>

      {selected && (
        <div style={{ marginTop: "20px" }}>
          <h3>Selected: {selected.subject}</h3>
          <textarea
            value={replyText}
            onChange={(e) => setReplyText(e.target.value)}
            placeholder="Type your reply..."
            rows={4}
            style={{ width: "100%" }}
          />
          <button onClick={handleReply}>Send Reply</button>
          <button onClick={handleSummarise}>Summarise</button>

          {summary && (
            <div style={{ marginTop: "10px", background: "#f0f0f0", padding: "10px" }}>
              <h4>Summary:</h4>
              <p>{summary}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
