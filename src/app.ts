import cors from "cors";
import express from "express";
import helmet from "helmet";
import morgan from "morgan";
import { healthRouter } from "./health/health.router";
import { stakingRouter } from "./staking/staking.router";

const app = express();
/**
 *  App Configuration
 */

app.use(
	morgan('[:date[clf]] ":method :url" :status - :response-time ms', {
		// Uptime checks hit /health every minute; keep them out of the access log.
		skip: (req) => req.originalUrl === "/health",
	}),
);
app.use(helmet());
app.use(cors());
app.use(express.json());
app.use("/health", healthRouter);
app.use("/api/stake", stakingRouter);

export default app;
