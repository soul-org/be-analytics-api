import { TtlCache } from "../src/staking/cache";

describe("TtlCache", () => {
	test("reloads after the TTL expires", async () => {
		let now = 0;
		const cache = new TtlCache<number>(1000, () => now);
		const load = jest.fn().mockResolvedValueOnce(1).mockResolvedValueOnce(2);
		await expect(cache.get("k", load)).resolves.toBe(1);
		now = 500;
		await expect(cache.get("k", load)).resolves.toBe(1);
		now = 1500;
		await expect(cache.get("k", load)).resolves.toBe(2);
		expect(load).toHaveBeenCalledTimes(2);
	});

	test("serves the last good value when a refresh fails", async () => {
		let now = 0;
		const cache = new TtlCache<number>(1000, () => now);
		await cache.get("k", async () => 1);
		now = 2000;
		await expect(cache.get("k", () => Promise.reject(new Error("down")))).resolves.toBe(1);
	});

	test("throws when nothing is cached and the load fails", async () => {
		const cache = new TtlCache<number>(1000);
		await expect(cache.get("k", () => Promise.reject(new Error("down")))).rejects.toThrow("down");
	});
});
