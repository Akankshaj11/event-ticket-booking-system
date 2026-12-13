import type { Request, Response } from "express";
import app from "../src/app";
import { connectDatabase } from "../src/config/database";

export default async function handler(
  req: Request,
  res: Response
) {
  try {
    await connectDatabase();
    return app(req, res);
  } catch {
    return res.status(503).json({
      success: false,
      message: "Database connection unavailable",
    });
  }
}