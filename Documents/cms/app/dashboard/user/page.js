"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

export default function UserDashboard() {
  const [summary, setSummary] = useState({
    contracts: 0,
    requests: 0,
    notifications: 0,
  });

  const [recentContracts, setRecentContracts] = useState([]);
  const [recentRequests, setRecentRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchDashboard() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          console.error("No token found");
          setLoading(false);
          return;
        }

        // =========================
        // FETCH CONTRACTS
        // =========================
        const contractsRes = await fetch("/api/cms/contracts/requests", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        let contractsData = { data: [] };

        try {
          const text = await contractsRes.text();
          contractsData = text ? JSON.parse(text) : { data: [] };
        } catch (e) {
          console.error("Contracts JSON error:", e);
        }

        // =========================
        // FETCH REQUESTS
        // =========================
        const requestsRes = await fetch("/api/lahd/requests", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        let requestsData = { data: [] };

        try {
          const text = await requestsRes.text();
          requestsData = text ? JSON.parse(text) : { data: [] };
        } catch (e) {
          console.error("Requests JSON error:", e);
        }

        // =========================
        // UPDATE STATE
        // =========================
        const contracts = contractsData.data || [];
        const requests = requestsData.data || [];

        setRecentContracts(contracts.slice(0, 5));
        setRecentRequests(requests.slice(0, 5));

        setSummary({
          contracts: contracts.length,
          requests: requests.length,
          notifications: 0,
        });
      } catch (err) {
        console.error("Dashboard fetch failed:", err);
      } finally {
        setLoading(false);
      }
    }

    fetchDashboard();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h1>User Dashboard</h1>

      {/* SUMMARY */}
      <div style={{ display: "flex", gap: "10px" }}>
        <Card title="My Contracts" value={summary.contracts} />
        <Card title="Legal Requests" value={summary.requests} />
        <Card title="Notifications" value={summary.notifications} />
      </div>

      {/* NAVIGATION */}
      <div style={{ marginTop: "20px" }}>
        <Link href="/dashboard/contracts">📄 Contracts</Link>
        <br />
        <Link href="/dashboard/lahd">⚖️ Legal Advisory</Link>
      </div>

      {/* RECENT CONTRACTS */}
      <div style={{ marginTop: "20px" }}>
        <h3>Recent Contracts</h3>

        {recentContracts.length === 0 ? (
          <p>No contracts found</p>
        ) : (
          <ul>
            {recentContracts.map((c) => (
              <li key={c.id}>
                <strong>{c.title}</strong> ({c.status || "pending"})
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* RECENT REQUESTS */}
      <div style={{ marginTop: "20px" }}>
        <h3>Recent Requests</h3>

        {recentRequests.length === 0 ? (
          <p>No requests found</p>
        ) : (
          <ul>
            {recentRequests.map((r) => (
              <li key={r.id}>
                <strong>{r.title}</strong> ({r.status || "pending"})
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

// CARD COMPONENT
function Card({ title, value }) {
  return (
    <div
      style={{
        padding: "10px",
        border: "1px solid #ddd",
        borderRadius: "8px",
        minWidth: "120px",
      }}
    >
      <h4>{title}</h4>
      <p>{value}</p>
    </div>
  );
}