"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const Editor = dynamic(
  () => import("../../components/editor"),
  {
    ssr: false,
  }
);

export default function LegalOfficerView() {
  const [contracts, setContracts] = useState([]);
  const [comments, setComments] = useState({});
  const [showForm, setShowForm] = useState(false);
  const [newContractTitle, setNewContractTitle] =
    useState("");
  const [showContracts, setShowContracts] =
    useState(false);
  const [realContracts, setRealContracts] =
    useState([]);
  const [
    newContractDescription,
    setNewContractDescription,
  ] = useState("");
  const [files, setFiles] = useState([]);

  // IMPORTANT
  const [selectedRequestId, setSelectedRequestId] =
    useState("");

  // =========================
  // FETCH CONTRACTS
  // =========================
  useEffect(() => {
    async function fetchContracts() {
      try {
        const token =
          localStorage.getItem("token");

        const res = await fetch(
          "/api/cms/contracts",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await res.json();

        if (
          res.ok &&
          Array.isArray(data.data)
        ) {
          setRealContracts(data.data);
        } else {
          setRealContracts([]);
        }
      } catch (err) {
        console.error(
          "Failed to fetch contracts:",
          err
        );

        setRealContracts([]);
      }
    }

    fetchContracts();
  }, []);

  // =========================
  // FETCH REQUESTS
  // =========================
  useEffect(() => {
    async function fetchRequests() {
      try {
        const token =
          localStorage.getItem("token");

        const res = await fetch(
          "/api/cms/contracts/requests/all",
          {
            method: "GET",
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        const data = await res.json();

        if (
          res.ok &&
          Array.isArray(data.data)
        ) {
          setContracts(data.data);
        } else {
          setContracts([]);
        }
      } catch (err) {
        console.error(
          "Failed to fetch contract requests:",
          err
        );

        setContracts([]);
      }
    }

    fetchRequests();
  }, []);

  const allRequests = Array.isArray(contracts)
    ? contracts
    : [];

  // =========================
  // COMMENT CHANGE
  // =========================
  const handleCommentChange = (
    id,
    value
  ) => {
    setComments((prev) => ({
      ...prev,
      [id]: value,
    }));
  };

  // =========================
  // SEND COMMENT
  // =========================
  const handleSave = async (id) => {
    const comment = comments[id];

    if (!comment?.trim()) {
      alert("Comment cannot be empty");
      return;
    }

    try {
      const token =
        localStorage.getItem("token");

      const res = await fetch(
        "/api/cms/contracts/requests/send",
        {
          method: "POST",
          headers: {
            "Content-Type":
              "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            request_id: id,
            comment,
          }),
        }
      );

      const data = await res.json();

      if (!res.ok) {
        alert(
          data.message ||
            "Failed to send comment"
        );
        return;
      }

      alert("Comment sent successfully");

      setContracts((prev) =>
        prev.map((c) =>
          c.contract_id === id
            ? {
                ...c,
                status: "Comment_sent",
                comment,
              }
            : c
        )
      );

      setComments((prev) => ({
        ...prev,
        [id]: "",
      }));
    } catch (err) {
      console.error(err);
      alert("Server error");
    }
  };

  // =========================
  // CREATE CONTRACT
  // =========================
  const handleCreateContract =
    async () => {
      if (!newContractTitle.trim()) {
        alert("Title required");
        return;
      }

      console.log(
        "SELECTED REQUEST ID:",
        selectedRequestId
      );

      // FIXED
      if (
        selectedRequestId === "" ||
        selectedRequestId === null ||
        selectedRequestId === undefined
      ) {
        alert(
          "Please select a request first"
        );
        return;
      }

      try {
        const token =
          localStorage.getItem("token");

        const res = await fetch(
          "/api/cms/contracts",
          {
            method: "POST",
            headers: {
              "Content-Type":
                "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              title: newContractTitle,
              description:
                newContractDescription,
              files,
              request_id:
                selectedRequestId,
            }),
          }
        );

        const data = await res.json();

        if (!res.ok) {
          alert(
            data.message ||
              "Failed to create contract"
          );

          return;
        }

        alert(
          "Contract created successfully"
        );

        // UPDATE CONTRACTS
        setRealContracts((prev) => [
          data.data,
          ...prev,
        ]);
        // REMOVE REQUEST FROM FRONTEND
      setContracts((prev) =>
        prev.filter(
          (request) =>
            String(request.id) !==
            String(selectedRequestId)
        )
      );

        // RESET FORM
        setSelectedRequestId("");
        setNewContractTitle("");
        setNewContractDescription("");
        setFiles([]);
        setShowForm(false);
      } catch (err) {
        console.error(err);
        alert("Server error");
      }
    };

  // =========================
  // FILE HANDLER
    
    const handleFileChange = async (e) => {
      const selected = Array.from(e.target.files || []);
      if (!selected.length) return;

      const uploadedFiles = [];

      for (const file of selected) {
        const formData = new FormData();
        formData.append("file", file);

        const res = await fetch("/api/upload", {
          method: "POST",
          body: formData,
        });

        const data = await res.json();

        if (res.ok) {
          uploadedFiles.push({
            name: file.name,
            url: data.url,
          });
        }
      }

      setFiles((prev) => [...prev, ...uploadedFiles]);
    };

    
  // =========================
  // HELPERS
  // =========================
  function parseFiles(input) {
    try {
      if (!input) return [];

      return typeof input === "string"
        ? JSON.parse(input)
        : input;
    } catch {
      return [];
    }
  }

  function getFileUrl(file) {
    return typeof file === "string"
      ? file
      : file?.url || file;
  }

  function getFileName(file, index) {
    if (typeof file === "string") {
      return file.split("/").pop();
    }

    return (
      file?.name || `file-${index + 1}`
    );
  }

  return (
    <div>
      <h2>⚖️ Legal Officer Panel</h2>

      {/* CONTRACT BUTTON */}
      <div
        style={{
          display: "flex",
          justifyContent: "flex-end",
        }}
      >
        <button
          onClick={() =>
            setShowContracts(
              !showContracts
            )
          }
        >
          📄 Contracts
        </button>
      </div>

      {/* CONTRACT LIST */}

      {showContracts && (
        <div style={formBox}>
          <h3>📄 Stored Contracts</h3>

          {realContracts.length === 0 ? (
            <p>No contracts found</p>
          ) : (
            realContracts.map((c, index) => {
              const contractFiles = parseFiles(c.file);

              return (
                <div
                  key={`contract-${c.id}-${index}`}
                  style={box}
                >
                  <div
  style={{
    display: "flex",
    justifyContent: "space-between",
    alignItems: "center",
  }}
>
                  <h3>{c.title}</h3>

                  <span
                    style={{
                      background: "#eef4ff",
                      color: "#1d4ed8",
                      padding: "4px 10px",
                      borderRadius: "20px",
                      fontSize: "12px",
                      fontWeight: "bold",
                    }}
                  >
                    Request ID: {c.request_id}
                  </span>
                </div>

                <p>{c.description}</p>

                <p>
                  <b>Status:</b> {c.status}
                </p>

                  {contractFiles.length > 0 && (
                    <div style={{ marginTop: "10px" }}>
                      <b>📎 Contract Files:</b>

                      {contractFiles.map((file, i) => (
                        <div key={i}>
                          <a
                            href={getFileUrl(file)}
                            target="_blank"
                            rel="noreferrer"
                          >
                            {getFileName(file, i)}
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
      )}

      {/* CREATE FORM */}
      {showForm && (
        <div style={formBox}>
          <h3>Create Contract</h3>

          <p>
            Selected Request ID:{" "}
            <b>
              {selectedRequestId ||
                "None"}
            </b>
          </p>

          <input
            placeholder="Contract title"
            value={newContractTitle}
            onChange={(e) =>
              setNewContractTitle(
                e.target.value
              )
            }
            style={{
              width: "100%",
              padding: "8px",
            }}
          />

          <div
            style={{
              marginTop: "10px",
            }}
          >
            <Editor
              value={
                newContractDescription
              }
              onChange={
                setNewContractDescription
              }
            />
          </div>

          <input
            type="file"
            multiple
            onChange={handleFileChange}
            style={{
              marginTop: "10px",
            }}
          />

          {/* FILE PREVIEW */}
          {files.length > 0 && (
            <div
              style={{
                marginTop: "10px",
              }}
            >
              <b>Selected Files:</b>

              {files.map((file, i) => (
                <div key={i}>
                  📎 {file.name}
                </div>
              ))}
            </div>
          )}

          <button
            onClick={
              handleCreateContract
            }
            style={{
              marginTop: "10px",
            }}
          >
            Create Contract
          </button>
        </div>
      )}

      {/* REQUESTS */}
      <h3
        style={{
          marginTop: "20px",
        }}
      >
        📥 User Requests
      </h3>

      {allRequests.length === 0 ? (
        <p>No requests found</p>
      ) : (
        allRequests.map((c, index) => {
          const requestFiles =
            parseFiles(c.request_file);

          return (
            <div
             key={`request-${c.id}-${index}`}
              style={{
                ...box,
                border:
                  String(
                    selectedRequestId
                  ) ===
                  String(c.id)
                    ? "2px solid blue"
                    : box.border,
              }}
            >
              <h3>{c.title}</h3>

              {/* SELECT REQUEST */}
              <button
                onClick={() => {
                  console.log(
                    "SELECTING REQUEST:",
                    c.id
                  );

                  // IMPORTANT FIX
                  const requestId =
                    String(
                      c.id
                    );

                  setSelectedRequestId(
                    requestId
                  );

                  setNewContractTitle(
                    c.title || ""
                  );

                  setNewContractDescription(
                    c.request_description ||
                      ""
                  );

                  setShowForm(true);

                  alert(
                    `Request ${requestId} selected`
                  );
                }}
                style={{
                  marginBottom:
                    "10px",
                }}
              >
                ✅ Select & Create Contract
              </button>

              <p>
                <b>
                  Requester
                  Requirement:
                </b>
              </p>

              {c.request_description && (
                <p>
                  {
                    c.request_description
                  }
                </p>
              )}

              {requestFiles.length >
                0 && (
                <div
                  style={{
                    marginTop:
                      "10px",
                  }}
                >
                  <b>
                    Attachments:
                  </b>

                  {requestFiles.map(
                    (file, i) => (
                      <div
                        key={`file-${i}`}
                      >
                        📎{" "}
                        <a
                          href={getFileUrl(
                            file
                          )}
                          target="_blank"
                          rel="noreferrer"
                        >
                          {getFileName(
                            file,
                            i
                          )}
                        </a>
                      </div>
                    )
                  )}
                </div>
              )}

              <p
                style={{
                  color: "gray",
                  fontSize:
                    "13px",
                }}
              >
                <select
                  value={
                    c.status ||
                    "Pending"
                  }
                  onChange={async (
                    e
                  ) => {
                    const value =
                      e.target
                        .value;

                    setContracts(
                      (prev) =>
                        prev.map(
                          (
                            item
                          ) =>
                            item.contract_id ===
                            c.contract_id
                              ? {
                                  ...item,
                                  status:
                                    value,
                                }
                              : item
                        )
                    );

                    try {
                      const token =
                        localStorage.getItem(
                          "token"
                        );

                      await fetch(
                        "/api/cms/contracts/requests/status",
                        {
                          method:
                            "POST",
                          headers:
                            {
                              "Content-Type":
                                "application/json",
                              Authorization: `Bearer ${token}`,
                            },
                          body: JSON.stringify(
                            {
                              request_id:
                                c.id,
                              status:
                                value,
                            }
                          ),
                        }
                      );
                    } catch (err) {
                      console.error(
                        "Status update failed",
                        err
                      );
                    }
                  }}
                >
                  <option value="Pending">
                    Pending
                  </option>

                  <option value="In_Review">
                    In_Review
                  </option>

                  <option value="Comment_sent">
                    Comment_sent
                  </option>
                </select>

                <br />

                Created:{" "}
                {c.created_at
                  ? new Date(
                      c.created_at
                    ).toLocaleString()
                  : "No date"}
              </p>

              {c.comment && (
                <div
                  style={{
                    background:
                      "#f4f4f4",
                    padding:
                      "10px",
                    borderRadius:
                      "6px",
                    marginTop:
                      "10px",
                  }}
                >
                  <b>
                    Previous
                    Comment:
                  </b>

                  <p>
                    {c.comment}
                  </p>
                </div>
              )}

              <textarea
                placeholder="Write comment..."
                value={
                  comments[
                    c.id
                  ] || ""
                }
                onChange={(e) =>
                  handleCommentChange(
                    c.id,
                    e.target.value
                  )
                }
                style={{
                  width: "100%",
                  height: "100px",
                  marginTop: "10px",
                  padding: "10px",
                }}
              />

              <button
                onClick={() =>
                  handleSave(
                    c.id
                  )
                }
                style={{
                  marginTop: "10px",
                }}
              >
                Send Comment
              </button>
            </div>
          );
        })
      )}
    </div>
   
  );
  
}

const box = {
  border: "1px solid #ddd",
  padding: "15px",
  marginBottom: "15px",
  borderRadius: "8px",
  background: "#fff",
};

const formBox = {
  border: "1px solid #ccc",
  padding: "15px",
  marginTop: "10px",
  borderRadius: "8px",
  background: "#f9f9f9",
};