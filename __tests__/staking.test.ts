import request from "supertest";

import app from "../src/app";
import { UpstreamError } from "../src/staking/providers/provider.interface";
import type { StakingDataProvider } from "../src/staking/providers/provider.interface";
import { StaticProvider } from "../src/staking/providers/static.provider";
import type { Staker } from "../src/staking/staking.interface";
import * as StakingSvc from "../src/staking/staking.service";

const matic = new StaticProvider({ token: "MATIC", address: "0xabc", commission: 5, apy: 10 });
const avaxStaker: Staker = { token: "AVAX", address: "NodeID-test", commission: 2, apy: 7.12 };

const avaxProvider = (fetch: () => Promise<Staker>): StakingDataProvider => ({ token: "AVAX", fetch });

describe("Staking", () => {
	afterEach(() => jest.restoreAllMocks());

	test("GET /api/stake returns every token", async () => {
		StakingSvc.configure([matic, avaxProvider(async () => avaxStaker)]);
		const res = await request(app).get("/api/stake");
		expect(res.status).toBe(200);
		expect(res.body).toEqual([{ token: "MATIC", address: "0xabc", commission: 5, apy: 10 }, avaxStaker]);
	});

	test("GET /api/stake/:token is case-insensitive", async () => {
		StakingSvc.configure([matic, avaxProvider(async () => avaxStaker)]);
		const res = await request(app).get("/api/stake/avax");
		expect(res.status).toBe(200);
		expect(res.body).toEqual(avaxStaker);
	});

	test("POL is accepted as the new name for MATIC", async () => {
		StakingSvc.configure([matic]);
		const res = await request(app).get("/api/stake/POL");
		expect(res.status).toBe(200);
		expect(res.body.token).toBe("MATIC");
	});

	test("unknown token returns a 404 JSON error", async () => {
		StakingSvc.configure([matic]);
		const res = await request(app).get("/api/stake/DOGE");
		expect(res.status).toBe(404);
		expect(res.body).toEqual({ error: "Not found" });
	});

	test("upstream failure with nothing cached returns 503 without leaking details", async () => {
		StakingSvc.configure([
			avaxProvider(async () => {
				throw new UpstreamError("connect ECONNREFUSED 10.0.0.1:443");
			}),
		]);
		jest.spyOn(console, "error").mockImplementation(() => undefined);
		const res = await request(app).get("/api/stake/AVAX");
		expect(res.status).toBe(503);
		expect(res.body).toEqual({ error: "Staking data source unavailable" });
		expect(JSON.stringify(res.body)).not.toContain("ECONNREFUSED");
	});

	test("unexpected error returns 500 without leaking details", async () => {
		StakingSvc.configure([
			avaxProvider(async () => {
				throw new Error("secret internals");
			}),
		]);
		jest.spyOn(console, "error").mockImplementation(() => undefined);
		const res = await request(app).get("/api/stake");
		expect(res.status).toBe(500);
		expect(res.body).toEqual({ error: "Internal error" });
	});

	test("live data is cached between requests", async () => {
		const fetch = jest.fn(async () => avaxStaker);
		StakingSvc.configure([avaxProvider(fetch)]);
		await request(app).get("/api/stake/AVAX");
		await request(app).get("/api/stake/AVAX");
		expect(fetch).toHaveBeenCalledTimes(1);
	});
});
