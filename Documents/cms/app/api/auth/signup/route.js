import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import pool from "../../../lib/db";

export async function POST(req) {
  try {
    const { name, email, password, department } = await req.json();

    // 1. Validate input
    if (!name || !email || !password) {
      return NextResponse.json(
        { message: "All required fields must be filled" },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // 2. Check if user exists
    const check = await pool.query(
      `SELECT id FROM users WHERE email = $1`,
      [cleanEmail]
    );

    if (check.rows.length > 0) {
      return NextResponse.json(
        { message: "User already exists" },
        { status: 409 }
      );
    }

    // 3. Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // 4. Insert user with AUTO role assignment
    const result = await pool.query(
      `
      INSERT INTO users (name, email, password, department, role_id, status)
      VALUES (
        $1, 
        $2, 
        $3, 
        $4, 
        (SELECT id FROM roles WHERE role_name = 'user'), 
        $5
      )
      RETURNING id, name, email, department, role_id
      `,
      [
        name.trim(),
        cleanEmail,
        hashedPassword,
        department?.trim() || null,
        "active"
      ]
    );

    const user = result.rows[0];

    return NextResponse.json({
      message: "User created successfully",
      user,
    });

  } catch (err) {
    console.error("🔥 SIGNUP ERROR:", err);

    return NextResponse.json(
      { message: "Server error", error: err.message },
      { status: 500 }
    );
  }
}