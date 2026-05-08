import { NextResponse } from "next/server";
import db from "../../../lib/db";
import { verifyAuth } from "../../../lib/auth";

export async function POST(req) {
  try {
    // =========================
    // AUTH
    // =========================
    const token = req.headers
      .get("authorization")
      ?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        { message: "Unauthorized" },
        { status: 401 }
      );
    }

    const user = verifyAuth(token);

    if (!user) {
      return NextResponse.json(
        { message: "Invalid token" },
        { status: 401 }
      );
    }

    // =========================
    // BODY
    // =========================
    const {
      title,
      description,
      files,
      request_id,
    } = await req.json();

    if (!title) {
      return NextResponse.json(
        { message: "Title is required" },
        { status: 400 }
      );
    }

    if (!request_id) {
      return NextResponse.json(
        { message: "request_id is required" },
        { status: 400 }
      );
    }

    // =========================
    // GET REQUESTER ID
    // =========================
    const requestResult = await db.query(
      `
      SELECT requester_id 
      FROM contract_requests 
      WHERE id = $1
      `,
      [request_id]
    );

    // IMPORTANT: validate request exists
    if (!requestResult.rows.length) {
      return NextResponse.json(
        { message: "Invalid request_id" },
        { status: 400 }
      );
    }

    const requester_id =
      requestResult.rows[0].requester_id;

    // =========================
    // CREATE CONTRACT ID
    // =========================
    const contractId = `CTR-${Date.now()}`;

    // =========================
    // INSERT CONTRACT
    // =========================
    const result = await db.query(
      `
      INSERT INTO contracts (
        contract_id,
        title,
        description,
        requester_id,
        request_id,
        status,
        request_description,
        draft_content,
        legal_officer_id,
        created_at,
        updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,NOW(),NOW())
      RETURNING *
      `,
      [
        contractId,
        title,
        description || "",
        requester_id, // ✅ from request table
        request_id,
        "draft",
        "",
        JSON.stringify(files || []),
        user.id, // ✅ legal officer from JWT
      ]
    );

    return NextResponse.json({
      message: "Contract created",
      data: result.rows[0],
    });
  } catch (err) {
    console.error("CREATE CONTRACT ERROR:", err);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}

// =========================
// GET CONTRACTS
// =========================
export async function GET() {
  try {
    const result = await db.query(`
      SELECT * 
      FROM contracts 
      ORDER BY created_at DESC
    `);

    return NextResponse.json({
      data: result.rows,
    });
  } catch (err) {
    console.error("GET CONTRACTS ERROR:", err);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}