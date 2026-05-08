import { NextResponse } from "next/server";
import pool from "../../../lib/db";
import jwt from "jsonwebtoken";

// =========================
// AUTH HELPER
// =========================
function verifyToken(req) {
  const authHeader = req.headers.get("authorization");

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  const token = authHeader.split(" ")[1];

  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
}

// =========================
// GET SINGLE CONTRACT
// =========================
export async function GET(req, { params }) {
  try {
    // 🔐 AUTH CHECK
    const user = verifyToken(req);

    if (!user) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const { id } = params;

    if (!id) {
      return NextResponse.json(
        { message: "Contract ID is required" },
        { status: 400 }
      );
    }

    // =========================
    // FETCH CONTRACT
    // =========================
    const result = await pool.query(
      `
      SELECT 
        c.id,
        c.title,
        c.description,
        c.status,
        c.created_at,
        c.created_by,
        u.name AS created_by_name
      FROM contracts c
      LEFT JOIN users u ON c.created_by = u.id
      WHERE c.id = $1
      `,
      [id]
    );

    const contract = result.rows[0];

    // =========================
    // NOT FOUND
    // =========================
    if (!contract) {
      return NextResponse.json(
        { message: "Contract not found" },
        { status: 404 }
      );
    }

    // =========================
    // RESPONSE
    // =========================
    return NextResponse.json({
      success: true,
      data: {
        id: contract.id,
        title: contract.title,
        description: contract.description,
        status: contract.status,
        created_at: contract.created_at,
        created_by: contract.created_by,
        created_by_name: contract.created_by_name,
      },
    });

  } catch (err) {
    console.error("CONTRACT BY ID ERROR:", err);

    return NextResponse.json(
      {
        success: false,
        message: "Server error",
      },
      { status: 500 }
    );
  }
}