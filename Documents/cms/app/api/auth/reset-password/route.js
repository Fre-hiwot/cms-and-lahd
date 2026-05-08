import { NextResponse } from "next/server";
import pool from "@/lib/db"; // PostgreSQL connection

export async function POST(req) {
  try {
    const { email } = await req.json();

    // 1. Validate input
    if (!email) {
      return NextResponse.json(
        { message: "Email is required" },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // 2. Check if user exists (PostgreSQL)
    const result = await pool.query(
      `
      SELECT id, email
      FROM users
      WHERE email = $1
      `,
      [cleanEmail]
    );

    const user = result.rows[0];

    // 3. User not found
    if (!user) {
      return NextResponse.json(
        { message: "Account is not registered" },
        { status: 404 }
      );
    }

    // 4. Generate reset token (TEMP SIMPLE VERSION)
    const token = crypto.randomUUID();
    const expiry = new Date(Date.now() + 1000 * 60 * 30); // 30 min

    // 5. Save token in DB (IMPORTANT)
    await pool.query(
      `
      UPDATE users
      SET reset_token = $1,
          reset_token_expiry = $2
      WHERE id = $3
      `,
      [token, expiry, user.id]
    );

    // 6. (TEMP RESPONSE — later replace with email sending)
    return NextResponse.json({
      message: "Reset link generated successfully",
      resetLink: `https://your-app.com/reset-password?token=${token}`,
      email: user.email,
    });

  } catch (err) {
    return NextResponse.json(
      { message: "Server error", error: err.message },
      { status: 500 }
    );
  }
}