import React, { useState } from "react";
import { sendRequest } from "../services/api";
import "../styles/Form.css";

function EmailForm({ setResult }) {
  const [request, setRequest] = useState("");
  const [taskType, setTaskType] = useState("draft");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const data = await sendRequest({ request, task_type: taskType });
    setResult(data);
    setLoading(false);
  };

  return (
    <div className="form-container">
      <h2>Email Agent</h2>
      <form onSubmit={handleSubmit}>
        <textarea
          rows="4"
          placeholder="Enter your email request..."
          value={request}
          onChange={(e) => setRequest(e.target.value)}
        />
        <select value={taskType} onChange={(e) => setTaskType(e.target.value)}>
          <option value="draft">Draft</option>
          <option value="reply">Reply</option>
          <option value="summarize">Summarize</option>
          <option value="tasks">Extract Tasks</option>
          <option value="tone">Adjust Tone</option>
        </select>
        <button type="submit" disabled={loading}>
          {loading ? "Processing..." : "Submit"}
        </button>
      </form>
    </div>
  );
}

export default EmailForm;
