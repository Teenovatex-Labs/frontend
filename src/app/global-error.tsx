"use client";

import { useEffect } from "react";
import { reportBrowserError } from "@/lib/monitor";
import { brand } from "@/styles/tokens";

// The last safety net, for a crash in the page shell itself. It must bring its own <html>.
export default function GlobalError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => {
    reportBrowserError(error);
  }, [error]);

  return (
    <html lang="en">
      <body style={{ margin: 0, minHeight: "100vh", display: "grid", placeItems: "center", background: brand.cream, color: brand.ink, fontFamily: "system-ui, sans-serif", textAlign: "center", padding: 24 }}>
        <main>
          <h1 style={{ fontSize: 28, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ margin: "0 0 20px", color: brand.muted }}>The team has been told. Please reload the page.</p>
          <button onClick={() => window.location.reload()} style={{ font: "inherit", fontWeight: 600, padding: "10px 20px", border: `1px solid ${brand.ink}`, background: brand.pink, borderRadius: 6, cursor: "pointer" }}>
            Reload
          </button>
        </main>
      </body>
    </html>
  );
}
