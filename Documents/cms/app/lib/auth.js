import jwt from "jsonwebtoken";

export function verifyAuth(req) {
  try {
    const authHeader = req.headers.get("authorization");

    if (!authHeader?.startsWith("Bearer ")) {
      return { error: "Unauthorized", status: 401 };
    }

    const token = authHeader.split(" ")[1];

    const user = jwt.verify(token, process.env.JWT_SECRET);

    return { user };
  } catch (err) {
    return { error: "Invalid or expired token", status: 401 };
  }
}