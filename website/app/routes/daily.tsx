import { useState } from "react";

export default function Daily() {
  const [demoVisible, setDemoVisible] = useState(false);

  return (
    <section>
      <title>Daily | Seeking His Kingdom</title>
      <h1>Daily</h1>
      <p>This destination is a placeholder.</p>
      <button
        type="button"
        aria-pressed={demoVisible}
        onClick={() => setDemoVisible((visible) => !visible)}
      >
        Toggle local demo
      </button>
      <p role="status">Demo is {demoVisible ? "on" : "off"}. This setting is temporary.</p>
    </section>
  );
}
