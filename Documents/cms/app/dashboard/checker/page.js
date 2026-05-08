"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

export default function CheckerDashboard() {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          setLoading(false);
          return;
        }

        const res = await fetch("/api/auth/me", {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        if (res.ok) {
          setUser(data.data);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  if (loading) return <p>Loading dashboard...</p>;
  if (!user) return <p>Unauthorized</p>;

  return (
    <div style={{ padding: "20px" }}>
      <h1>⚖️ Legal Officer Dashboard</h1>
      <p>Welcome, {user.name}</p>

      {/* =========================
          DASHBOARD BOXES
      ========================= */}
      <div style={grid}>

        {/* CONTRACTS BOX */}
        <div
          style={card}
          onClick={() => router.push("/dashboard/contracts")}
        >
          <h2>📄 Contracts</h2>
          <p>Review and manage contract requests</p>
        </div>

        {/* LAHD BOX */}
        <div
          style={card}
          onClick={() => router.push("/dashboard/lahd")}
        >
          <h2>⚖️ Legal Adviser Help Desk</h2>
          <p>Handle legal advisory requests</p>
        </div>

      </div>
    </div>
  );
}

/* =========================
   STYLES
========================= */

const grid = {
  display: "grid",
  gridTemplateColumns: "repeat(2, 1fr)",
  gap: "20px",
  marginTop: "20px",
};

const card = {
  padding: "20px",
  border: "1px solid #ddd",
  borderRadius: "10px",
  cursor: "pointer",
  backgroundColor: "#f9f9f9",
  transition: "0.3s",
};