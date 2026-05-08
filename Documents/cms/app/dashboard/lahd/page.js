"use client";

import { useEffect, useState, useCallback } from "react";
import RequesterView from "../../../app/components/lahd/RequesterView";
import LegalOfficerView from "../../../app/components/lahd/LegalOfficerView";

export default function LAHDPage() {
  const [user, setUser] = useState(null);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const getToken = () =>
    typeof window !== "undefined"
      ? localStorage.getItem("token")
      : null;

  const fetchRequests = useCallback(async () => {
    try {
      const token = getToken();

      if (!token) return;

      const res = await fetch("/api/lahd/requests", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
        setRequests(Array.isArray(data.data) ? data.data : []);
      } else {
        setRequests([]);
      }
    } catch (err) {
      console.error("Fetch requests error:", err);
      setRequests([]);
    }
  }, []);

  useEffect(() => {
    async function load() {
      try {
        const token = getToken();

        if (!token) {
          setLoading(false);
          return;
        }

        const headers = {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        };

        // USER
        const userRes = await fetch("/api/auth/me", { headers });
        const userData = await userRes.json();

        if (userRes.ok) {
          setUser(userData.data);
        }

        // REQUESTS
        await fetchRequests();

      } catch (err) {
        console.error("LAHD page error:", err);
      } finally {
        setLoading(false);
      }
    }

    load();
  }, [fetchRequests]);

  if (loading) return <p>Loading legal requests...</p>;
  if (!user) return <p>Unauthorized - Please login again</p>;

  const role = (user.role_name || "").toLowerCase();

  const isRequester = role === "user";
  const isLegalOfficer = role === "legal officer";

  return (
    <div style={{ padding: "20px" }}>
      <h1>⚖️ LAHD</h1>

      {isRequester && (
        <RequesterView
          user={user}
          requests={requests}
          refreshRequests={fetchRequests}   // ✅ FIX HERE
        />
      )}

      {isLegalOfficer && (
        <LegalOfficerView
          user={user}
          requests={requests}
          refreshRequests={fetchRequests}
        />
      )}

      {!isRequester && !isLegalOfficer && (
        <p>No permission</p>
      )}
    </div>
  );
}