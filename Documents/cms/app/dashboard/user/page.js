"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function UserDashboard() {
  const [summary, setSummary] = useState({
    contracts: 0,
    requests: 0,
    notifications: 0,
  });

  const [contracts, setContracts] = useState([]);
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [activeView, setActiveView] = useState("dashboard");

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setLoading(false);
          return;
        }

        // =========================
        // CONTRACTS
        // =========================
        const contractsRes = await fetch("/api/cms/contracts", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const contractsData = await contractsRes.json();

        const allContracts = contractsData.data || [];

        // ONLY REAL CONTRACTS
        const validContracts = allContracts.filter(
          (c) => c.status === "Rejected" || c.status === "Approved"
        );

        // =========================
        // REQUESTS
        // =========================
        const requestsRes = await fetch("/api/lahd", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const requestsData = await requestsRes.json();
        const allRequests = requestsData.data || [];

        setContracts(allContracts);
        setRequests(allRequests);

        setSummary({
          contracts: validContracts.length,
          requests: allRequests.length,
          notifications: 0,
        });
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;

  // =========================
  // DASHBOARD VIEW
  // =========================
  if (activeView === "dashboard") {
    return (
      <div style={{ padding: "20px" }}>
        <h1>User Dashboard</h1>

        {/* CARDS (CLICKABLE) */}
        <div style={{ display: "flex", gap: "10px" }}>
          <Card
            title="My Contracts"
            value={summary.contracts}
            onClick={() => setActiveView("contracts")}
          />
          <Card
            title="Legal Requests"
            value={summary.requests}
            onClick={() => setActiveView("requests")}
          />
          <Card
            title="Notifications"
            value={summary.notifications}
            onClick={() => setActiveView("notifications")}
          />
        </div>

        {/* LINKS */}
        <div style={{ marginTop: "20px" }}>
          <Link href="/dashboard/contracts">📄 Contracts Page</Link>
          <br />
          <Link href="/dashboard/lahd">⚖️ Legal Advisory Page</Link>
        </div>
      </div>
    );
  }

  // =========================
  // CONTRACT VIEW
  // =========================
  if (activeView === "contracts") {
    return (
      <div style={{ padding: "20px" }}>
        <button onClick={() => setActiveView("dashboard")}>
          ⬅ Back
        </button>

        <h2>My Contracts</h2>

        {contracts.length === 0 ? (
          <p>No contracts found</p>
        ) : (
          contracts.map((c) => (
            <div key={c.id} style={box}>
              <h3>{c.title}</h3>
              <p>Status: {c.status}</p>
              <p>{c.description}</p>
            </div>
          ))
        )}
      </div>
    );
  }

  // =========================
  // REQUEST VIEW
  // =========================
  if (activeView === "requests") {
    return (
      <div style={{ padding: "20px" }}>
        <button onClick={() => setActiveView("dashboard")}>
          ⬅ Back
        </button>

        <h2>Legal Requests</h2>

        {requests.length === 0 ? (
          <p>No requests found</p>
        ) : (
          requests.map((r) => (
            <div key={r.id} style={box}>
              <h3>{r.title}</h3>
              <p>Status: {r.status}</p>
              <p>{r.description}</p>
              {r.response && (
                <div style={{ color: "green" }}>
                  <b>Response:</b> {r.response}
                </div>
              )}
            </div>
          ))
        )}
      </div>
    );
  }
}

// =========================
// CARD
// =========================
function Card({ title, value, onClick }) {
  return (
    <div
      onClick={onClick}
      style={{
        padding: "10px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        minWidth: "120px",
        cursor: "pointer",
        background: "#f9f9f9",
      }}
    >
      <h4>{title}</h4>
      <p>{value}</p>
    </div>
  );
}

// STYLE
const box = {
  border: "1px solid #ddd",
  padding: "10px",
  marginTop: "10px",
  borderRadius: "6px",
};