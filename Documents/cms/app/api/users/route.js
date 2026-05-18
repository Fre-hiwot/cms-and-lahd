import { NextResponse } from "next/server";
import pool from "../../lib/db";
import jwt from "jsonwebtoken";

function verifyToken(req) {
  const auth = req.headers.get("authorization");

  console.log("AUTH HEADER:", auth);

  if (!auth?.startsWith("Bearer ")) {
    return null;
  }

  try {
    const token = auth.split(" ")[1];

    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    console.log("JWT ERROR:", err.message);
    return null;
  }
}

export async function GET(req) {
  try {
    const user = verifyToken(req);

    console.log("USER:", user);

    if (!user?.id) {
      return NextResponse.json(
        {
          success: false,
          message: "Unauthorized",
        },
        { status: 401 }
      );
    }

   const result = await pool.query(`
    SELECT
      u.id,
      u.name,
      u.email,
      u.role_id,
      r.role_level,
      r.role_name AS role_name,
      u.department,
      u.status,
      u.created_at
    FROM users u
    LEFT JOIN roles r
      ON u.role_id = r.id
    ORDER BY u.created_at DESC
  `);

    console.log("USERS:", result.rows);

    return NextResponse.json({
      success: true,
      data: result.rows,
    });

  } catch (err) {
    console.error("USERS ERROR:", err);

    return NextResponse.json(
      {
        success: false,
        message: err.message,
      },
      { status: 500 }
    );
  }
}