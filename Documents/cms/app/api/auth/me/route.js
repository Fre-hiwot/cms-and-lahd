import { NextResponse } from "next/server";
import pool from "../../../lib/db";
import { verifyAuth } from "../../../lib/auth";

export async function GET(req) {
  try {
    const auth = verifyAuth(req);

    if (auth?.error) {
      return NextResponse.json(
        { message: auth.error },
        { status: auth.status }
      );
    }

    const userId = auth.user.id;

    const result = await pool.query(
      `
      SELECT u.id, u.name, u.email, r.role_name, r.role_level
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.id = $1
      `,
      [userId]
    );

    const user = result.rows[0];

    if (!user) {
      return NextResponse.json(
        { message: "User not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: user,
    });

  } catch (err) {
    console.error("ME ERROR:", err);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}