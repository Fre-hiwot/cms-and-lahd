import { NextResponse } from "next/server";
import db from "../../../../lib/db";
import { verifyToken } from "../../../../lib/auth";

// =========================
// GET SINGLE REQUEST
// =========================
export async function GET(req, { params }) {
  try {
    const authHeader =
      req.headers.get("authorization");

    const token =
      authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        {
          message: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    const user = verifyToken(token);

    if (!user) {
      return NextResponse.json(
        {
          message: "Invalid token",
        },
        {
          status: 401,
        }
      );
    }

    const { id } = params;

    const [rows] = await db.query(
      `
      SELECT
        id,
        title,
        description,
        request_file,
        requester_id,
        answer,
        status,
        created_at
      FROM lahd_requests
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!rows.length) {
      return NextResponse.json(
        {
          message:
            "Request not found",
        },
        {
          status: 404,
        }
      );
    }

    return NextResponse.json({
      data: rows[0],
    });

  } catch (err) {
    console.error(
      "GET BY ID error:",
      err
    );

    return NextResponse.json(
      {
        message: "Server error",
      },
      {
        status: 500,
      }
    );
  }
}

// =========================
// ANSWER LEGAL REQUEST
// =========================
export async function PUT(req, { params }) {
  try {
    const authHeader =
      req.headers.get("authorization");

    const token =
      authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        {
          message: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    const user = verifyToken(token);

    if (!user) {
      return NextResponse.json(
        {
          message: "Invalid token",
        },
        {
          status: 401,
        }
      );
    }

    const roleName = (
      user.role_name || ""
    ).toLowerCase();

    // =========================
    // ONLY LEGAL OFFICERS
    // =========================
    if (
      roleName !==
      "legal officer"
    ) {
      return NextResponse.json(
        {
          message:
            "Access denied",
        },
        {
          status: 403,
        }
      );
    }

    const { id } = params;

    const body = await req.json();

    const {
      answer,
      status,
    } = body;

    if (!answer?.trim()) {
      return NextResponse.json(
        {
          message:
            "Answer is required",
        },
        {
          status: 400,
        }
      );
    }

    // =========================
    // UPDATE REQUEST
    // =========================
    await db.query(
      `
      UPDATE lahd_requests
      SET
        answer = ?,
        status = ?,
        assigned_officer_id = ?
      WHERE id = ?
      `,
      [
        answer,
        status || "answered",
        user.id,
        id,
      ]
    );

    return NextResponse.json({
      message:
        "Response submitted successfully",
    });

  } catch (err) {
    console.error(
      "PUT error:",
      err
    );

    return NextResponse.json(
      {
        message: "Server error",
      },
      {
        status: 500,
      }
    );
  }
}

// =========================
// DELETE REQUEST
// =========================
export async function DELETE(
  req,
  { params }
) {
  try {
    const authHeader =
      req.headers.get("authorization");

    const token =
      authHeader?.split(" ")[1];

    if (!token) {
      return NextResponse.json(
        {
          message: "Unauthorized",
        },
        {
          status: 401,
        }
      );
    }

    const user = verifyToken(token);

    if (!user) {
      return NextResponse.json(
        {
          message: "Invalid token",
        },
        {
          status: 401,
        }
      );
    }

    const { id } = params;

    // =========================
    // CHECK OWNER
    // =========================
    const [rows] = await db.query(
      `
      SELECT requester_id
      FROM lahd_requests
      WHERE id = ?
      LIMIT 1
      `,
      [id]
    );

    if (!rows.length) {
      return NextResponse.json(
        {
          message:
            "Request not found",
        },
        {
          status: 404,
        }
      );
    }

    const request =
      rows[0];

    const roleName = (
      user.role_name || ""
    ).toLowerCase();

    const isOwner =
      Number(
        request.requester_id
      ) === Number(user.id);

    const isLegalOfficer =
      roleName ===
      "legal officer";

    if (
      !isOwner &&
      !isLegalOfficer
    ) {
      return NextResponse.json(
        {
          message:
            "Access denied",
        },
        {
          status: 403,
        }
      );
    }

    // =========================
    // DELETE
    // =========================
    await db.query(
      `
      DELETE FROM lahd_requests
      WHERE id = ?
      `,
      [id]
    );

    return NextResponse.json({
      message:
        "Request deleted successfully",
    });

  } catch (err) {
    console.error(
      "DELETE error:",
      err
    );

    return NextResponse.json(
      {
        message: "Server error",
      },
      {
        status: 500,
      }
    );
  }
}