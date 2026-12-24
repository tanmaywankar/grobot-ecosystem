import { fromNodeHeaders } from "better-auth/node";
import { auth } from "../auth.js";

export async function authGuard(req, res, next) {
  try {
    const session = await auth.api.getSession({
      headers: fromNodeHeaders(req.headers),
    });

    if (!session || !session.user) {
      return res.status(401).json({
        success: false,
        error: "Unauthorized: valid session required",
      });
    }

    req.user = {
      userId: session.user.id,
      email: session.user.email,
      name: session.user.name,
    };
    req.session = session.session;

    next();
  } catch (err) {
    console.error("[AuthGuard Error]:", err.message);
    return res.status(401).json({
      success: false,
      error: "Unauthorized: session verification failed",
    });
  }
}
