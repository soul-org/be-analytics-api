import { loadStakingConfig } from "../src/staking/config";

describe("loadStakingConfig", () => {
	test("uses mainnet defaults", () => {
		expect(loadStakingConfig({})).toEqual({
			avaxRpcUrl: "https://api.avax.network/ext/bc/P",
			avaxNodeId: "NodeID-4KXitMCoE9p2BHA6VzXtaTxLoEjNDo2Pt",
			cacheTtlMs: 600000,
			upstreamTimeoutMs: 5000,
		});
	});

	test("rejects a non-https RPC URL", () => {
		expect(() => loadStakingConfig({ AVAX_P_CHAIN_RPC_URL: "http://example.com" })).toThrow("https");
	});

	test("rejects a node id without the NodeID- prefix", () => {
		expect(() => loadStakingConfig({ AVAX_VALIDATOR_NODE_ID: "abc" })).toThrow("NodeID-");
	});

	test("rejects a non-positive TTL", () => {
		expect(() => loadStakingConfig({ STAKING_CACHE_TTL_MS: "0" })).toThrow("STAKING_CACHE_TTL_MS");
	});
});
