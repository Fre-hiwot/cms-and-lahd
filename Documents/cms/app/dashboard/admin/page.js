"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  PieChart,
  Pie,
  Cell,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from "recharts";

export default function AdminDashboard() {
  const [users, setUsers] = useState([]);
  const [contracts, setContracts] = useState([]);
  const [legalRequests, setLegalRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const pathname = usePathname();

  const menuItems = [
    { name: "Dashboard", href: "/dashboard/admin" },
    { name: "User Management", href: "/dashboard/admin/users" },
    { name: "Contract Management", href: "/dashboard/admin/contracts" },
    { name: "Legal Adviser Help Desk", href: "/dashboard/admin/helpdesk" },
    { name: "Settings", href: "/dashboard/admin/settings" },
  ];

  // ✅ ROLE MAP (FINAL FIX)
    const allowedRoles = {
      1: "Division Manager / Department Director",
      2: "Legal Officer",
      3: "Requester",
    };

    const filteredUsers = users.filter(
      (u) => allowedRoles[u.role_level]
    );
  useEffect(() => {
    fetchAll();
  }, []);

  async function fetchAll() {
    try {
      const token = localStorage.getItem("token");

      const headers = {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      };

      const [usersRes, contractsRes, legalRes] = await Promise.all([
        fetch("/api/users", { headers }),
        fetch("/api/cms/contracts", { headers }),
        fetch("/api/lahd/requests", { headers }),
      ]);

      const usersData = await usersRes.json();
      const contractsData = await contractsRes.json();
      const legalData = await legalRes.json();

      if (usersData.success) setUsers(usersData.data || []);
      if (contractsData.success) setContracts(contractsData.data || []);
      if (legalData.success) setLegalRequests(legalData.data || []);

    } catch (err) {
      console.error("FETCH ERROR:", err);
    } finally {
      setLoading(false);
    }
  }

    const roleSummary = Object.values(
  users.reduce((acc, user) => {
    const level = Number(user.role_level);

    let roleName = null;

    switch (level) {
      case 1:
        roleName = "Division Manager / Department Director";
        break;
      case 2:
        roleName = "Legal Officer";
        break;
      case 3:
        roleName = "Requester";
        break;
      default:
        return acc;
    }

    if (!acc[roleName]) {
      acc[roleName] = {
        name: roleName,
        value: 0,
      };
    }

    acc[roleName].value += 1;

    return acc;
  }, {})
);

    const pieData = roleSummary;

  const COLORS = ["#2563eb", "#16a34a", "#f59e0b", "#ef4444"];

  const months = [
    "Jan","Feb","Mar","Apr","May","Jun",
    "Jul","Aug","Sep","Oct","Nov","Dec"
  ];

  const getMonth = (dateStr) => {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return null;
    return months[d.getMonth()];
  };

  const barData = months.map((m) => ({
    name: m,
    contracts: contracts.filter((c) => getMonth(c.created_at) === m).length,
    legalRequests: legalRequests.filter((l) => getMonth(l.created_at) === m).length,
  }));

  return (
    <div className="min-h-screen bg-gray-100">

      <header className="w-full bg-white shadow-md px-8 py-4 flex justify-between">
        <h1 className="text-3xl font-bold text-gray-800">
          Admin Dashboard
        </h1>
        <div>Welcome Admin</div>
      </header>

      <div className="flex">

        <aside className="w-72 min-h-screen bg-gray-900 text-white p-4">
          <h2 className="text-2xl font-bold mb-6">Admin Panel</h2>

          <ul className="space-y-3">
            {menuItems.map((item) => {
              const active = pathname === item.href;

              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`block px-4 py-3 rounded ${
                      active
                        ? "bg-blue-600"
                        : "hover:bg-gray-800 text-gray-300"
                    }`}
                  >
                    {item.name}
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        <main className="flex-1 p-8">

          {loading ? (
            <p>Loading...</p>
          ) : (
            <>
              {/* STATS */}
              <div className="grid md:grid-cols-3 gap-6 mb-8">

              <div className="bg-white p-6 rounded shadow">
                <h2>Total Users</h2>
                <p className="text-2xl font-bold">{filteredUsers.length}</p>
              </div>

                <div className="bg-white p-6 rounded shadow">
                  <h2>Total Contracts</h2>
                  <p className="text-2xl font-bold">{contracts.length}</p>
                </div>

                <div className="bg-white p-6 rounded shadow">
                  <h2>Legal Requests</h2>
                  <p className="text-2xl font-bold">{legalRequests.length}</p>
                </div>

              </div>

              {/* CHARTS */}
              <div className="grid lg:grid-cols-2 gap-6">

                {/* PIE */}
                <div className="bg-white p-6 rounded shadow">
                  <h2 className="font-bold mb-4">Users Distribution</h2>

                  <div style={{ width: "100%", height: 320 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={110}
                          label
                        >
                          {pieData.map((_, i) => (
                            <Cell key={i} fill={COLORS[i % COLORS.length]} />
                          ))}
                        </Pie>

                        <Tooltip
                          formatter={(value, name, props) => [
                            value,
                            props.payload.name,
                          ]}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* BAR */}
                <div className="bg-white p-6 rounded shadow">
                  <h2 className="font-bold mb-4">
                    Contracts vs Legal Requests
                  </h2>

                  <div style={{ width: "100%", height: 320 }}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={barData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="contracts" fill="#2563eb" />
                        <Bar dataKey="legalRequests" fill="#16a34a" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            </>
          )}

        </main>
      </div>
    </div>
  );
}