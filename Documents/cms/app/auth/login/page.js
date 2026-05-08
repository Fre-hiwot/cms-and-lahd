"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // ✅ Basic validation
    if (!email || !password) {
      setError("Email and password are required");
      setLoading(false);
      return;
    }

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.toLowerCase().trim(),
          password
        })
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.message || "Login failed");
        setLoading(false);
        return;
      }

      // ✅ Store user (and token if you added JWT)
      localStorage.setItem("user", JSON.stringify(data.user));
      if (data.token) {
        localStorage.setItem("token", data.token);
      }

      // ⚠️ IMPORTANT FIX: match backend field
      const role = data.user.role || data.user.role_name;

      // =========================
      // ROLE-BASED REDIRECT
      // =========================
      if (role === "user") {
        router.push("/dashboard/user");
      } 
      else if (role === "legal officer") {
        router.push("/dashboard/checker");
      } 
      else if (role === "Division Manager" || role === "Department Director") {
        router.push("/dashboard/maker");
      } 
      else if (role === "admin") {
        router.push("/dashboard/admin");
      } 
      else {
        alert("Unauthorized role or invalid account");
        router.push("/auth/login");
      }

    } catch (err) {
      setError("Something went wrong");
    }

    setLoading(false);
  };

  return (
    <div style={{ maxWidth: "400px", margin: "100px auto" }}>
      <h2>Login</h2>

      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          style={{ width: "100%", padding: "10px", marginBottom: "10px" }}
        />

        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          style={{ width: "100%", padding: "10px", marginBottom: "10px" }}
        />

        {error && <p style={{ color: "red" }}>{error}</p>}

        <button
          type="submit"
          disabled={loading}
          style={{ width: "100%", padding: "10px" }}
        >
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>

      <p
        style={{ marginTop: "10px", color: "blue", cursor: "pointer" }}
        onClick={() => router.push("/auth/reset-password")}
      >
        Forgot Password?
      </p>

      <p style={{ marginTop: "5px" }}>
        Don't have an account?{" "}
        <span
          style={{ color: "blue", cursor: "pointer" }}
          onClick={() => router.push("/auth/signup")}
        >
          Sign up
        </span>
      </p>
    </div>
  );
}