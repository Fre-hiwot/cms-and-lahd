"use client";

import { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import DOMPurify from "dompurify";
import { uploadFile } from "../../lib/uploadFile";

const Editor = dynamic(() => import("../../components/editor"), {
  ssr: false,
});

export default function RequesterView({ user }) {
  const [contracts, setContracts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [files, setFiles] = useState([]);
  const [expanded, setExpanded] = useState({});
  const [loading, setLoading] = useState(false);

  const safeUser = user || {};

  useEffect(() => {
    fetchContracts();
  }, []);

  const myContracts = useMemo(() => {
    if (!safeUser?.id) return [];

    return Array.isArray(contracts)
      ? contracts.filter((c) => c.requester_id === safeUser.id)
      : [];
  }, [contracts, safeUser?.id]);

  function toggleExpand(id) {
    setExpanded((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  }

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
        uploaded.push({
          name: file.name,
          url,
        });
      } catch (err) {
        console.error("Upload failed:", err);
      }
    }

    setFiles((prev) => [...prev, ...uploaded]);
    e.target.value = null;
  };

  async function fetchContracts() {
    try {
      const token = localStorage.getItem("token");

      const res = await fetch("/api/cms/contracts/requests", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();

      if (res.ok) {
        setContracts(data.data || []);
      }
    } catch (err) {
      console.error("Fetch error:", err);
    }
  }

  async function createRequest() {
    if (!title.trim()) return alert("Title is required");

    const token = localStorage.getItem("token");
    if (!token) return alert("Not authenticated");

    try {
      setLoading(true);

      const res = await fetch("/api/cms/contracts/requests", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          request_description: description,
          request_file: files.map((f) => f.url),
        }),
      });

      const text = await res.text();

      let data;
      try {
        data = text ? JSON.parse(text) : null;
      } catch {
        return alert("Server returned invalid response");
      }

      if (!res.ok) {
        return alert(data?.message || "Failed to submit request");
      }

      setTitle("");
      setDescription("");
      setFiles([]);
      setShowForm(false);

      fetchContracts();
    } catch (err) {
      console.error(err);
      alert("Network error");
    } finally {
      setLoading(false);
    }
  }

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
    if (typeof file === "string") {
      return file.split("/").pop();
    }
    return file?.name || "unknown file";
  }

  function getFileUrl(file) {
    return typeof file === "string" ? file : file?.url || "";
  }

  return (
    <div>
      <h2>👤 My Requests</h2>

      <button onClick={() => setShowForm(!showForm)}>
        ➕ Create New Request
      </button>

      {showForm && (
        <>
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
        </>
      )}

      {myContracts.length === 0 ? (
        <p>No requests found</p>
      ) : (
        myContracts.map((c) => {
          const safeHTML = DOMPurify.sanitize(
            expanded[c.id]
              ? c.request_description
              : DOMPurify.sanitize(c.request_description, {
                  ALLOWED_TAGS: [],
                }).slice(0, 200)
          );

          const fileList = parseFiles(c.request_file);

          return (
            <div key={c.id} style={box}>
              <h3>{c.title}</h3>

              {/* ✅ CONTRACT META (FIXED) */}
              <div style={{ color: "gray", fontSize: "13px" }}>
                🕒 Created:{" "}
                {c.created_at
                  ? new Date(c.created_at).toLocaleString()
                  : "No date"}{" "}
                | 📌 Status: {c.status || "pending"}
              </div>

              <div dangerouslySetInnerHTML={{ __html: safeHTML }} />

              {c.request_description &&
                c.request_description.length > 200 && (
                  <button
                    onClick={() => toggleExpand(c.id)}
                    style={showBtn}
                  >
                    {expanded[c.id]
                      ? "Show less ▲"
                      : "Show more ▼"}
                  </button>
                )}

              {/* FILES (CLEAN — NO METADATA HERE) */}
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

// styles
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