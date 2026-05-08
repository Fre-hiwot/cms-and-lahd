"use client";

import { useEffect, useState } from "react";
import RequesterView from "../../../app/components/contracts/RequesterView";
import LegalOfficerView from "../../../app/components/contracts/LegalOfficerView";

export default function ContractsPage() {
  const [user, setUser] = useState(null);
  const [contracts, setContracts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          console.warn("No token found");
          setLoading(false);
          return;
        }

        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        // =========================
        // GET USER
        // =========================
        const userRes = await fetch("/api/auth/me", { headers });
        const userData = await userRes.json();

        console.log("USER:", userRes.status, userData);

        if (userRes.ok) {
          setUser(userData.data);
        }

        // =========================
        // GET CONTRACTS
        // =========================
        const res = await fetch("/api/cms/contracts", { headers });
      let data = null;

        try {
          const text = await res.text();
          data = text ? JSON.parse(text) : null;
        } catch (err) {
          console.error("Contracts JSON parse error:", err);
          data = null;
        }
        console.log("CONTRACTS:", res.status, data);

        if (!res.ok) {
          setContracts([]);
          return;
        }

        const list = Array.isArray(data.data) ? data.data : [];
        setContracts(list);

      } catch (err) {
        console.error("Contracts page error:", err);
        setContracts([]);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, []);

  // =========================
  // LOADING
  // =========================
  if (loading) return <p>Loading contracts...</p>;

  // =========================
  // AUTH CHECK
  // =========================
  if (!user) return <p>Unauthorized - Please login again</p>;

  const roleName = (user.role_name || "").toLowerCase();

  const isRequester = roleName === "user";
  const isLegalOfficer = roleName === "legal officer";

  return (
    <div style={{ padding: "20px" }}>
      <h1>📄 Contracts</h1>

      {/* =========================
          ROLE BASED VIEWS
      ========================= */}

      {isRequester && (
        <RequesterView contracts={contracts} user={user} />
      )}

      {isLegalOfficer && (
        <LegalOfficerView contracts={contracts} user={user} />
      )}

      {!isRequester && !isLegalOfficer && (
        <p>You do not have permission to view contracts.</p>
      )}
    </div>
  );
}