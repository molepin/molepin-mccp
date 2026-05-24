/**
 * pages/index.js
 *
 * Home page of scan.molepin.com.
 *
 * Layout:
 *   ┌──────────────────────────────────────────────────────────────┐
 *   │  MCCPScan          [search box: txhash / addr / digest]      │
 *   ├──────────────────────────────────────────────────────────────┤
 *   │  Recent transfers                                            │
 *   │  ┌──────────┬───────────┬─────────┬────────┬────────────┐    │
 *   │  │ srcChain │ dstChain  │ amount  │ status │  time      │    │
 *   │  ├──────────┼───────────┼─────────┼────────┼────────────┤    │
 *   │  │ BSC      │ Polygon   │ 100 MOL │  ✓     │  2 min ago │    │
 *   │  │ Tron     │ BSC       │ 50 MOL  │  ...   │  3 min ago │    │
 *   │  └──────────┴───────────┴─────────┴────────┴────────────┘    │
 *   └──────────────────────────────────────────────────────────────┘
 */
import { useState } from "react";
import useSWR from "swr";
import Link from "next/link";

const fetcher = (url) => fetch(url).then(r => r.json());

const CHAIN_NAMES = {
  56:  "BSC",
  137: "Polygon",
  [0x2b6653dc]: "Tron",
};

export default function Home() {
  const { data, error } = useSWR("/api/transfers?limit=50", fetcher, {
    refreshInterval: 5000,
  });
  const [search, setSearch] = useState("");

  return (
    <div style={{ fontFamily: "system-ui, sans-serif", maxWidth: 1200, margin: "0 auto", padding: "2rem" }}>
      <header style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "2rem" }}>
        <h1 style={{ margin: 0 }}>
          <span style={{ color: "#1E2761" }}>MCCP</span>
          <span style={{ color: "#666" }}>Scan</span>
        </h1>
        <form onSubmit={(e) => {
          e.preventDefault();
          if (search) window.location.href = `/tx/${search}`;
        }}>
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tx hash, address, or digest…"
            style={{ width: 400, padding: "0.5rem", border: "1px solid #ccc", borderRadius: 4 }}
          />
        </form>
      </header>

      <h2>Recent transfers</h2>
      {error && <p style={{ color: "red" }}>Failed to load.</p>}
      {!data && <p>Loading…</p>}
      {data && (
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: "#f0f0f0" }}>
              <th style={th}>From</th>
              <th style={th}>To</th>
              <th style={th}>Amount</th>
              <th style={th}>Status</th>
              <th style={th}>Src Tx</th>
              <th style={th}>Time</th>
            </tr>
          </thead>
          <tbody>
            {data.items.map(item => (
              <tr key={item.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={td}>{CHAIN_NAMES[item.srcChainId] || item.srcChainId}</td>
                <td style={td}>{CHAIN_NAMES[item.dstChainId] || item.dstChainId}</td>
                <td style={td}>{formatAmount(item.amount)} MOL</td>
                <td style={td}>
                  <StatusBadge status={item.status} />
                </td>
                <td style={td}>
                  <Link href={`/tx/${item.srcTx}`}>{item.srcTx.slice(0, 10)}…</Link>
                </td>
                <td style={td}>{timeAgo(item.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

const th = { textAlign: "left", padding: "0.5rem", fontWeight: 600 };
const td = { padding: "0.5rem", fontFamily: "monospace", fontSize: 13 };

function StatusBadge({ status }) {
  const c = {
    pending:   { bg: "#FFF3CD", fg: "#856404", label: "Pending" },
    delivered: { bg: "#D4EDDA", fg: "#155724", label: "Delivered" },
    failed:    { bg: "#F8D7DA", fg: "#721C24", label: "Failed" },
  }[status] || { bg: "#eee", fg: "#333", label: status };
  return (
    <span style={{
      background: c.bg, color: c.fg, padding: "2px 8px",
      borderRadius: 4, fontSize: 12, fontWeight: 500,
    }}>{c.label}</span>
  );
}

function formatAmount(s) {
  try {
    return (BigInt(s) / BigInt(1e15)).toString().replace(/(\d)(?=(\d{3})+$)/g, "$1,") + " (×1e-3)";
  } catch { return s; }
}

function timeAgo(iso) {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
  return `${Math.floor(diff/86400)}d ago`;
}
