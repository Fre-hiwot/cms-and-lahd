"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Editor = dynamic(
  () => import("../../components/editor"),
  { ssr: false }
);

export default function LegalOfficerView() {
  const [requests, setRequests] = useState([]);
  const [selectedRequestId, setSelectedRequestId] = useState("");
  const [response, setResponse] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(false);

  // =========================
  // FETCH REQUESTS
  // =========================
  useEffect(() => {
    async function fetchRequests() {
      try {
        const token = localStorage.getItem("token");

        const res = await fetch("/api/lahd/requests", {
          method: "GET",
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });

        const data = await res.json();

        if (res.ok && Array.isArray(data.data)) {
          setRequests(data.data);
        } else {
          setRequests([]);
        }
      } catch (err) {
        console.error("Failed to fetch requests:", err);
        setRequests([]);
      }
    }

    fetchRequests();
  }, []);

  // =========================
  // SELECT REQUEST
  // =========================
  function selectRequest(r) {
    console.log("SELECTED REQUEST:", r);
    setSelectedRequestId(r.id);
    setResponse(r.response || "");
    setShowForm(true);
  }

  // =========================
  // SEND RESPONSE
  // =========================
  async function sendResponse() {
    console.log("SENDING:", {
      request_id: selectedRequestId,
      response,
    });
    if (!selectedRequestId) {
      alert("No request selected");
      return;
    }

    if (!response || !response.trim()) {
      alert("Response cannot be empty");
      return;
    }

    try {
      setLoading(true);
        const token = localStorage.getItem("token");
        const res = await fetch("/api/lahd/respond", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
            request_id: selectedRequestId,
            response,
        }),
        });

       const text = await res.text();

      console.log("RAW RESPONSE:", text);
      console.log("STATUS:", res.status);

      let data = {};

      try {
        data = text ? JSON.parse(text) : {};
      } catch (e) {
        console.log("JSON PARSE ERROR:", e);
      }
        if (!res.ok) {
          console.log("❌ SERVER STATUS:", res.status);
          console.log("❌ SERVER RAW TEXT:", text);
          console.log("❌ SERVER PARSED:", data);

          alert(
            `Error ${res.status}: ${data.message || text || "Failed to save response"}`
          );

          return;
        }

        alert("Response sent successfully");

        setRequests((prev) =>
        prev.filter((r) => r.id !== selectedRequestId)
        );

      // Reset
      setShowForm(false);
      setResponse("");
      setSelectedRequestId("");

    } catch (err) {
      console.error(err);
      alert("Server error");
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // FILE HELPER
  // =========================
  function renderFiles(files) {
    if (!files) return [];

    try {
      const parsed = typeof files === "string"
        ? JSON.parse(files)
        : files;

      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  return (
    <div>
      <h2>⚖️ Legal Adviser Help Desk</h2>

      {/* =========================
          REQUEST LIST
      ========================= */}
      {requests.length === 0 ? (
        <p>No requests found</p>
      ) : (
        requests.map((r) => {
          const files = renderFiles(r.request_file);

          return (
            <div key={r.id} style={box}>
              <h3>{r.title}</h3>

              <p style={{ fontSize: "13px", color: "gray" }}>
                 Status: {r.status || "pending"} <br />
                {" "}
                {r.created_at
                  ? new Date(r.created_at).toLocaleString()
                  : "No date"}
              </p>

              <div
                dangerouslySetInnerHTML={{
                  __html: r.description || "",
                }}
              />

              {/* FILES */}
              {files.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <b>Attachments:</b>
                  {files.map((f, i) => (
                    <div key={i}>
                      📎{" "}
                      <a href={f} target="_blank" rel="noreferrer">
                        file {i + 1}
                      </a>
                    </div>
                  ))}
                </div>
              )}

              {/* RESPONSE DISPLAY */}
              {r.response && (
                <div style={responseBox}>
                  <b>⚖️ Legal Adviser Response:</b>
                  <div dangerouslySetInnerHTML={{ __html: r.response }} />
                </div>
              )}

              <button onClick={() => selectRequest(r)} style={btn}>
                ✍️ Give Legal Advice
              </button>
            </div>
          );
        })
      )}

      {/* =========================
          RESPONSE FORM
      ========================= */}
      {showForm && (
        <div style={formBox}>
          <h3>Write Legal Advice</h3>

          <Editor value={response} onChange={setResponse} />

          <button onClick={sendResponse} disabled={loading} style={btn}>
            {loading ? "Sending..." : "Send Response"}
          </button>
        </div>
      )}
    </div>
  );
}

// =========================
// STYLES
// =========================
const box = {
  border: "1px solid #ddd",
  padding: "12px",
  marginTop: "10px",
  borderRadius: "6px",
};

const formBox = {
  marginTop: "15px",
  padding: "12px",
  border: "1px solid #ccc",
  background: "#f9f9f9",
  borderRadius: "6px",
};

const responseBox = {
  marginTop: "10px",
  padding: "10px",
  background: "#ecfdf5",
  border: "1px solid #10b981",
  borderRadius: "6px",
};

const btn = {
  marginTop: "10px",
  padding: "8px 12px",
  cursor: "pointer",
};