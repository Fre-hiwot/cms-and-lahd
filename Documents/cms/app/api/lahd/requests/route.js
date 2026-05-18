import { NextResponse } from "next/server";
import pool from "../../../lib/db";
import jwt from "jsonwebtoken";
import crypto from "crypto";

// =========================
// AUTH
// =========================
function verifyToken(req) {
  const auth = req.headers.get("authorization");

  if (!auth?.startsWith("Bearer ")) return null;

  try {
    return jwt.verify(auth.split(" ")[1], process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

// =========================
// GET REQUESTS
// =========================
export async function GET(req) {
  try {
    const user = verifyToken(req);

    if (!user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized", data: [] },
        { status: 401 }
      );
    }

    const role = user.role; // IMPORTANT: from JWT

    let query = `
      SELECT 
        id,
        advisory_id,
        title,
        description,
        request_file,
        requester_id,
        status,
        created_at,
        response
      FROM legal_requests
    `;

    let params = [];

    // 👇 REQUESTER ONLY SEES THEIR OWN REQUESTS
    if (role === "requester") {
      query += ` WHERE requester_id = $1`;
      params.push(user.id);
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, params);

    return NextResponse.json({
      success: true,
      data: result.rows,
    });

  } catch (err) {
    console.error("GET ERROR:", err);

    return NextResponse.json(
      { success: false, message: "Server error", data: [] },
      { status: 500 }
    );
  }
}

// =========================
// POST REQUEST (USER CREATES REQUEST)
// =========================
export async function POST(req) {
  try {
    const user = verifyToken(req);

    if (!user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const { title, description, request_file } = body;

    if (!title?.trim()) {
      return NextResponse.json(
        { success: false, message: "Title required" },
        { status: 400 }
      );
    }

    const advisory_id = crypto.randomUUID();

    const result = await pool.query(
      `
      INSERT INTO legal_requests
      ( title, description, request_file, requester_id, status)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
      `,
      [
        
        title,
        description || "",
        JSON.stringify(request_file || []),
        user.id,
        "pending",
      ]
    );

    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });

  } catch (err) {
    console.error("POST ERROR:", err);

    return NextResponse.json(
      { success: false, message: "Server error" },
      { status: 500 }
    );
  }
}