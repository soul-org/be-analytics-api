import express, { type Request, type Response } from "express";
import { UpstreamError } from "./providers/provider.interface";
import type { Staker } from "./staking.interface";
import * as StakingSvc from "./staking.service";

export const stakingRouter = express.Router();

const sendError = (res: Response, e: unknown) => {
	if (e instanceof UpstreamError) {
		console.error(`Upstream staking data unavailable: ${e.message}`);
		res.status(503).json({ error: "Staking data source unavailable" });
		return;
	}
	console.error(e);
	res.status(500).json({ error: "Internal error" });
};

stakingRouter.get("/", async (req: Request, res: Response) => {
	try {
		const stakings: Staker[] = await StakingSvc.findAll();
		res.status(200).json(stakings);
	} catch (e) {
		sendError(res, e);
	}
});

stakingRouter.get("/:token", async (req: Request, res: Response) => {
	const token: string = req.params.token;

	try {
		const staking: Staker | undefined = await StakingSvc.findOne(token);
		if (staking) {
			res.status(200).json(staking);
		} else {
			res.status(404).json({ error: "Not found" });
		}
	} catch (e) {
		sendError(res, e);
	}
});
