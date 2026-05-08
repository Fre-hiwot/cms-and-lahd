import { NextResponse } from "next/server";
import pool from "../../../../lib/db";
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

    const result = await pool.query(
      `
      SELECT 
        id,
        title,
        request_description,
        request_file,
        requester_id,
        created_at
      FROM contract_requests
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
// POST REQUEST (FIXED)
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

    const { title, request_description, request_file } = body;

    if (!title) {
      return NextResponse.json(
        { success: false, message: "Title required" },
        { status: 400 }
      );
    }

    const result = await pool.query(
      `
      INSERT INTO contract_requests
      (title, request_description, request_file, requester_id)
      VALUES ($1, $2, $3, $4)
      RETURNING *
      `,
      [
        title,
        request_description || "",
        JSON.stringify(request_file || []),
        user.id,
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