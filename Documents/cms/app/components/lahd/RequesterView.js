"use client";

import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import DOMPurify from "dompurify";
import { uploadFile } from "../../lib/uploadFile";

const Editor = dynamic(
  () => import("../../components/editor"),
  { ssr: false }
);

export default function RequesterView({ requests = [], user }) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(false);

  const safeUser = user || {};

  // =========================
  // FILTER MY REQUESTS (FIXED)
  // =========================
  const myRequests = useMemo(() => {
    if (!safeUser?.id) return [];

    return Array.isArray(requests)
      ? requests.filter(
          (r) =>
            String(r.requester_id) === String(safeUser.id)
        )
      : [];
  }, [requests, safeUser?.id]);

  function toggleExpand(id) {
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

  // =========================
  // FILE UPLOAD
  // =========================
  const handleFileChange = async (e) => {
    const selected = Array.from(e.target.files || []);
    if (!selected.length) return;

    const MAX_SIZE = 1 * 1024 * 1024;
    const uploaded = [];

    for (const file of selected) {
      if (file.size > MAX_SIZE) {
        alert(`${file.name} is larger than 1MB`);
        continue;
      }

      try {
        const url = await uploadFile(file);
        uploaded.push({ name: file.name, url });
      } catch (err) {
        console.error("Upload failed:", err);
      }
    }

    setFiles((prev) => [...prev, ...uploaded]);
    e.target.value = null;
  };

  // =========================
  // CREATE REQUEST
  // =========================
  async function createRequest() {
    if (!title.trim()) return alert("Title is required");

    const token = localStorage.getItem("token");
    if (!token) return alert("Not authenticated");

    try {
      setLoading(true);

      const res = await fetch("/api/lahd/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          description,
          request_file: files.map((f) => f.url),
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        return alert(data?.message || "Failed to submit request");
      }

      setTitle("");
      setDescription("");
      setFiles([]);
      setShowForm(false);

    } catch (err) {
      console.error(err);
      alert("Network error");
    } finally {
      setLoading(false);
    }
  }

  // =========================
  // FILE HELPERS
  // =========================
  function parseFiles(input) {
    try {
      return Array.isArray(input)
        ? input
        : JSON.parse(input || "[]");
    } catch {
      return [];
    }
  }

  function getFileName(file) {
    if (typeof file === "string") return file.split("/").pop();
    return file?.name || "file";
  }

  function getFileUrl(file) {
    return typeof file === "string" ? file : file?.url || "";
  }

  return (
    <div>
      <h2>⚖️ My Legal Requests</h2>

      <button onClick={() => setShowForm(!showForm)}>
        ➕ Create Request
      </button>

      {/* =========================
          FORM
      ========================= */}
      {showForm && (
        <div style={{ marginTop: "10px" }}>
          <input
            placeholder="Title *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            style={input}
          />

          <div style={formBox}>
            <Editor value={description} onChange={setDescription} />
          </div>

          <input type="file" multiple onChange={handleFileChange} />

          <button
            onClick={createRequest}
            disabled={loading}
            style={{ marginTop: "10px" }}
          >
            {loading ? "Submitting..." : "Submit Request"}
          </button>
        </div>
      )}

      {/* =========================
          LIST
      ========================= */}
      {myRequests.length === 0 ? (
        <p>No requests found</p>
      ) : (
        myRequests.map((r) => {
          const safeHTML = DOMPurify.sanitize(
            expanded[r.id]
              ? r.description
              : (r.description || "").slice(0, 200)
          );

          const fileList = parseFiles(r.request_file);

          return (
            <div key={r.id} style={box}>
              <h3>{r.title}</h3>

              <div style={{ color: "gray", fontSize: "13px" }}>
                🕒 Created:{" "}
                {r.created_at
                  ? new Date(r.created_at).toLocaleString()
                  : "No date"}{" "}
                | 📌 Status: {r.status || "pending"}
              </div>

              <div dangerouslySetInnerHTML={{ __html: safeHTML }} />

              {r.description?.length > 200 && (
                <button onClick={() => toggleExpand(r.id)} style={showBtn}>
                  {expanded[r.id] ? "Show less ▲" : "Show more ▼"}
                </button>
              )}

              {fileList.length > 0 && (
                <div style={{ marginTop: "10px" }}>
                  <b>Attachments:</b>

                  {fileList.map((file, i) => (
                    <div key={i} style={{ marginBottom: "6px" }}>
                      📎{" "}
                      <a
                        href={getFileUrl(file)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {getFileName(file)}
                      </a>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })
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
  border: "1px solid #ccc",
  padding: "10px",
  marginTop: "10px",
  background: "#f9f9f9",
  borderRadius: "6px",
};

const input = {
  width: "100%",
  padding: "8px",
  marginTop: "10px",
};

const showBtn = {
  marginTop: "8px",
  background: "none",
  border: "none",
  color: "blue",
  cursor: "pointer",
};