import { NextResponse } from "next/server";
import pool from "../../../../../lib/db";
import jwt from "jsonwebtoken";

function verifyToken(req) {
  const auth = req.headers.get("authorization");
  if (!auth?.startsWith("Bearer ")) return null;

  try {
    return jwt.verify(auth.split(" ")[1], process.env.JWT_SECRET);
  } catch {
    return null;
  }
}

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
      SELECT *
      FROM contract_requests cr
      WHERE NOT EXISTS (
        SELECT 1
        FROM contracts c
        WHERE c.request_id = cr.id
      )
      ORDER BY cr.created_at DESC
    `);
    
    return NextResponse.json({
      success: true,
      data: result.rows,
    });

  } catch (err) {
    console.error("API ERROR:", err);

    return NextResponse.json(
      { success: false, message: "Server error", data: [] },
      { status: 500 }
    );
  }
}