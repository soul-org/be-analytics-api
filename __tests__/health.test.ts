import request from "supertest";

import app from "../src/app";
import * as StakingSvc from "../src/staking/staking.service";

describe("Health", () => {
	afterEach(() => {
		jest.restoreAllMocks();
	});

	describe("GET /health", () => {
		test("Should return 200 with status ok", async () => {
			const res = await request(app).get("/health");
			expect(res.status).toBe(200);
			expect(res.body.status).toBe("ok");
			expect(typeof res.body.uptime).toBe("number");
			expect(typeof res.body.version).toBe("string");
		});

		test("Should not call the staking store", async () => {
			const findAll = jest.spyOn(StakingSvc, "findAll");
			const findOne = jest.spyOn(StakingSvc, "findOne");
			await request(app).get("/health");
			expect(findAll).not.toHaveBeenCalled();
			expect(findOne).not.toHaveBeenCalled();
		});
	});
});
