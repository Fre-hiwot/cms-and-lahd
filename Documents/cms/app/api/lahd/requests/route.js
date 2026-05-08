import { NextResponse } from "next/server";
import pool from "../../../lib/db";
import jwt from "jsonwebtoken";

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
// GET LEGAL REQUESTS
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

    const result = await pool.query(
      `
      SELECT 
        id,
        advisory_id,
        title,
        description,
        requester_id,
        status,
        created_at
      FROM legal_requests
      WHERE requester_id = $1
      ORDER BY created_at DESC
      `,
      [user.id]
    );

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
// POST LEGAL REQUEST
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
    const { title, description } = body;

    if (!title) {
      return NextResponse.json(
        { success: false, message: "Title required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      INSERT INTO legal_requests
      (advisory_id, title, description, requester_id, status)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
      `,
      [
        crypto.randomUUID(),
        title,
        description || "",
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