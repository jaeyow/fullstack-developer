"use client";

import { useRef, useState, type ComponentProps } from "react";

export function CodeBlock(props: ComponentProps<"pre">) {
  const pre = useRef<HTMLPreElement>(null);
  const [label, setLabel] = useState("Copy");

  async function copy() {
    try {
      await navigator.clipboard.writeText(pre.current?.textContent ?? "");
      setLabel("Copied");
    } catch {
      setLabel("Press Ctrl+C");
      const range = document.createRange();
      range.selectNodeContents(pre.current!);
      getSelection()?.removeAllRanges();
      getSelection()?.addRange(range);
    }
    setTimeout(() => setLabel("Copy"), 2000);
  }

  return (
    <div className="code-block">
      <button type="button" onClick={copy} aria-live="polite">
        {label}
      </button>
      <pre {...props} ref={pre} />
    </div>
  );
}
