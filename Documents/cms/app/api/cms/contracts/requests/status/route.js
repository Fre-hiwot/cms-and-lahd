router.post("/api/cms/contracts/requests/status", async (req, res) => {
  try {
    const { request_id, status } = req.body;

    if (!request_id || !status) {
      return res.status(400).json({
        success: false,
        message: "request_id and status are required",
      });
    }

    // strict allowed list (your format)
    const allowedStatuses = [
      "Pending",
      "In_Review",
      "Approved",
      "Rejected",
      "Completed",
      "Comment_sent",
    ];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid status value",
      });
    }

    const result = await db.query(
      `
      UPDATE contract_requests
      SET status = $1,
          updated_at = NOW()
      WHERE id = $2
      RETURNING *
      `,
      [status, request_id]
    );

    if (result.rowCount === 0) {
      return res.status(404).json({
        success: false,
        message: "Request not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Status updated successfully",
      data: result.rows[0],
    });

  } catch (err) {
    console.error("Status update error:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});