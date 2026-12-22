"use client";
import { useEffect, useState } from "react";
export function Endpoint({ origin }: { origin?: string }) {
  const [url, setUrl] = useState(origin ? new URL("/mcp", origin).href : "/mcp");
  const [message, setMessage] = useState("Copy URL");
  useEffect(() => {
    if (!origin) setUrl(new URL("/mcp", location.origin).href);
  }, [origin]);
  return (
    <div className="inlineControls">
      <code className="break-all">{url}</code>
      <button
        className="btn small"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setMessage("Copied");
          } catch {
            setMessage("Select the URL to copy");
          }
        }}
      >
        {message}
      </button>
    </div>
  );
}
