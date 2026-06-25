import React, { useState } from "react";
import EmailForm from "../components/EmailForm";
import ResultDisplay from "../components/ResultDisplay";

function Home() {
  const [result, setResult] = useState(null);

  return (
    <div>
      <EmailForm setResult={setResult} />
      <ResultDisplay result={result} />
    </div>
  );
}

export default Home;
