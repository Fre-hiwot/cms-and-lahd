import { NextResponse } from "next/server";
import db from "../../../lib/db";
import { verifyAuth } from "../../../lib/auth";

export async function POST(req) {
  try {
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
    if (user.role !== "legal_officer") {
      return NextResponse.json(
        {
          message:
            "Only legal officers can create contracts",
        },
        { status: 403 }
      );
    }
    
    const {
      title,
      description,
      files = [],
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

    // Get requester
    const requestResult = await db.query(
      `SELECT requester_id FROM contract_requests WHERE id = $1`,
      [request_id]
    );

    if (!requestResult.rows.length) {
      return NextResponse.json(
        { message: "Invalid request_id" },
        { status: 400 }
      );
    }

    const requester_id = requestResult.rows[0].requester_id;

    const contractId = `CTR-${Date.now()}`;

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
        file,
        legal_officer_id,
        created_at,
        updated_at
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,NOW(),NOW())
      RETURNING *
      `,
      [
        contractId,
        title,
        description || "",
        requester_id,
        request_id,
        "draft",
        "",
        "",
        JSON.stringify(files), // ✅ FIXED
        user.id,
      ]
    );

    // remove request
    await db.query(
      `DELETE FROM contract_requests WHERE id = $1`,
      [request_id]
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

//// ======================
// GET CONTRACTS
// ======================
export async function GET(req) {
  try {
    const result = await db.query(`
      SELECT
        id,
        contract_id,
        title,
        description,
        status,
        requester_id,
        request_id,
        legal_officer_id,
        created_at,
        updated_at
      FROM contracts
      ORDER BY created_at DESC
    `);

    return NextResponse.json({
      success: true,
      data: result.rows,
    });

  } catch (err) {
    console.error("GET CONTRACTS ERROR:", err);

    return NextResponse.json(
      {
        success: false,
        message: "Server error",
      },
      { status: 500 }
    );
  }
}