import React from "react";
import "../styles/Result.css";

function ResultDisplay({ result }) {
  if (!result) return null;

  return (
    <div className="result-container">
      <h3>Result</h3>
      <p><strong>Subject:</strong> {result.subject}</p>
      <p><strong>Body:</strong></p>
      <pre>{result.body}</pre>
    </div>
  );
}

export default ResultDisplay;
