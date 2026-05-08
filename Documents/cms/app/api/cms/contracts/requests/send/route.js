import { NextResponse } from "next/server";
import pool from "../../../../../lib/db";

export async function POST(req) {
  try {
    const body = await req.json();

    const { request_id, comment } = body;

    if (!request_id || !comment) {
      return NextResponse.json(
        { message: "Missing fields" },
        { status: 400 }
      );
    }

    // =========================
    // SAVE CONTRACT DRAFT
    // =========================
    await pool.query(
      `
      UPDATE contract_requests
      SET
        comment = $1,
        status = $2,
        updated_at = NOW()
      WHERE id = $3
      `,
      [
        comment,
        "sent_to_requester",
        request_id,
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Contract sent successfully",
    });

  } catch (err) {
    console.error("SEND CONTRACT ERROR:", err);

    return NextResponse.json(
      { message: "Server error" },
      { status: 500 }
    );
  }
}