import { NextResponse } from "next/server";
import pool from "../../../lib/db";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export async function POST(req) {
  try {
    const { email, password } = await req.json();

    // =========================
    // 1. VALIDATION
    // =========================
    if (!email || !password) {
      return NextResponse.json(
        { message: "Email and password are required" },
        { status: 400 }
      );
    }

    const cleanEmail = email.toLowerCase().trim();

    // =========================
    // 2. FIND USER + ROLE
    // =========================
    const result = await pool.query(
      `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.password,
        u.status,
        u.department,
        r.role_name,
        r.role_level
      FROM users u
      LEFT JOIN roles r ON u.role_id = r.id
      WHERE u.email = $1
      `,
      [cleanEmail]
    );

    const user = result.rows[0];

    // =========================
    // 3. USER NOT FOUND
    // =========================
    if (!user) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    // =========================
    // 4. CHECK STATUS
    // =========================
    if (user.status !== "active") {
      return NextResponse.json(
        { message: "Account is not active" },
        { status: 403 }
      );
    }

    // =========================
    // 5. VERIFY PASSWORD
    // =========================
    const isValidPassword = await bcrypt.compare(
      password,
      user.password
    );

    if (!isValidPassword) {
      return NextResponse.json(
        { message: "Invalid email or password" },
        { status: 401 }
      );
    }

    // =========================
    // 6. GENERATE JWT TOKEN
    // =========================
    const token = jwt.sign(
      {
        id: user.id,
        role: user.role_name,
      },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    // =========================
    // 7. SUCCESS RESPONSE
    // =========================
    return NextResponse.json({
      message: "Login successful",
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role_name: user.role_name,
        role_level: user.role_level,
        department: user.department,
      },
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}