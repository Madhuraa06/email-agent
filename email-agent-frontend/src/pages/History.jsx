import React, { useEffect, useState } from "react";

export default function History() {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    const stored = JSON.parse(localStorage.getItem("emailHistory")) || [];
    setHistory(stored.reverse()); // show latest first
  }, []);

  return (
    <div style={{ textAlign: "center", marginTop: "50px" }}>
      <h2>📜 History</h2>
      {history.length === 0 ? (
        <p>No past tasks yet.</p>
      ) : (
        <div style={{ width: "70%", margin: "auto", textAlign: "left" }}>
          {history.map((item, index) => (
            <div
              key={index}
              style={{
                background: "#fff",
                borderRadius: "10px",
                padding: "20px",
                marginBottom: "20px",
                boxShadow: "0 4px 12px rgba(0,0,0,0.2)"
              }}
            >
              <h3>
                {item.taskType.toUpperCase()} — {item.subject}
              </h3>
              <p style={{ whiteSpace: "pre-line" }}>{item.body}</p>
              <p><strong>Status:</strong> {item.status}</p>
              <p style={{ fontSize: "12px", color: "gray" }}>
                Saved on: {item.timestamp}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
