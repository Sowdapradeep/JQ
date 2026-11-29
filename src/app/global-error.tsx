"use client";

// Replaces the root layout when it fails, so it cannot use globals.css or the theme: keep it self-contained.
export default function GlobalError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          background: "#fcfcfd",
          color: "#18181b",
        }}
      >
        <title>Something went wrong</title>
        <div style={{ textAlign: "center", padding: 24 }}>
          <h1 style={{ fontSize: 20, fontWeight: 600, margin: "0 0 8px" }}>Something went wrong</h1>
          <p style={{ color: "#71717a", margin: "0 0 20px" }}>Please try again in a moment.</p>
          <button
            onClick={() => retry()}
            style={{
              background: "#4f46e5",
              color: "white",
              border: 0,
              borderRadius: 8,
              padding: "8px 16px",
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
        </div>
      </body>
    </html>
  );
}
