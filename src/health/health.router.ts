import express, { type Request, type Response } from "express";

export const healthRouter = express.Router();

/**
 * Liveness check. Answers 200 while the process is up and never touches the staking store,
 * so Cloud Run uptime checks stay cheap and do not depend on upstream data sources.
 */
healthRouter.get("/", (req: Request, res: Response) => {
	res.status(200).json({
		status: "ok",
		uptime: process.uptime(),
		version: process.env.npm_package_version ?? "unknown",
	});
});
