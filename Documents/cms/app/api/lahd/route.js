import { NextResponse } from "next/server";
import pool from "../../lib/db";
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
// GET DASHBOARD DATA (LEGAL OFFICER VIEW)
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

    const result = await pool.query(`
      SELECT 
        id,
        advisory_id,
        title,
        description,
        request_file,
        requester_id,
        status,
        response,
        created_at
      FROM legal_requests
      ORDER BY created_at DESC
    `);

    return NextResponse.json({
      success: true,
      data: result.rows,
    });

  } catch (err) {
    console.error("LAHD DASHBOARD ERROR:", err);

    return NextResponse.json(
      { success: false, message: "Server error", data: [] },
      { status: 500 }
    );
  }
}