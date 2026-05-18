import { NextResponse } from "next/server";
import pool from "../../../lib/db";
import jwt from "jsonwebtoken";

// =========================
// AUTH
// =========================
function verifyToken(req) {
  const auth = req.headers.get("authorization");

  if (!auth?.startsWith("Bearer ")) {
    console.log("NO AUTH HEADER");
    return null;
  }

  try {
    return jwt.verify(auth.split(" ")[1], process.env.JWT_SECRET);
  } catch (err) {
    console.log("JWT ERROR:", err.message);
    return null;
  }
}

// =========================
// POST RESPONSE
// =========================
export async function POST(req) {
  try {
    const user = verifyToken(req);

    console.log("USER:", user);

    if (!user?.id) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    const body = await req.json();

    const request_id = body.request_id;
    const responseText = body.response;

    console.log("REQUEST ID:", request_id);
    console.log("RESPONSE:", responseText);
    console.log("USER ID:", user.id);

    if (!request_id || !responseText?.trim()) {
      return NextResponse.json(
        { success: false, message: "Missing data" },
        { status: 400 }
      );
    }

    // =========================
    // DATABASE UPDATE
    // =========================
    const result = await pool.query(
      `
      UPDATE legal_requests
      SET
        response = $1,
        advisory_id = $2,
        status = 'answered',
        responded_at = NOW()
      WHERE id = $3
      RETURNING *
      `,
      [responseText, user.id, request_id]
    );

    console.log("ROW COUNT:", result.rowCount);
    console.log("UPDATED ROW:", result.rows[0]);

    // =========================
    // NOT FOUND CASE
    // =========================
    if (result.rowCount === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No matching request ID found",
        },
        { status: 404 }
      );
    }

    // =========================
    // SUCCESS
    // =========================
    return NextResponse.json({
      success: true,
      data: result.rows[0],
    });

  } catch (err) {
    console.error("FULL ERROR:", err);

    return NextResponse.json(
      {
        success: false,
        message: err.message,
         detail: err.toString(),
      },
      { status: 500 }
    );
  }
}