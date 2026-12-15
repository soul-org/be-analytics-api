import axios from "axios";

import { AvalancheProvider } from "../src/staking/providers/avalanche.provider";
import { UpstreamError } from "../src/staking/providers/provider.interface";

jest.mock("axios");
const post = axios.post as jest.MockedFunction<typeof axios.post>;

const NODE = "NodeID-4KXitMCoE9p2BHA6VzXtaTxLoEjNDo2Pt";
const provider = new AvalancheProvider({ rpcUrl: "https://example.invalid/ext/bc/P", nodeId: NODE, timeoutMs: 1000 });

const YEAR = 365 * 24 * 60 * 60;
const validator = {
	nodeID: NODE,
	startTime: "1700000000",
	endTime: String(1700000000 + YEAR),
	weight: "2000000000000", // 2,000 AVAX in nAVAX
	potentialReward: "140000000000", // 140 AVAX over one year => 7%
	delegationFee: "2.0000",
};

describe("AvalancheProvider", () => {
	afterEach(() => post.mockReset());

	test("maps a P-Chain validator to a Staker", async () => {
		post.mockResolvedValue({ data: { result: { validators: [validator] } } });
		await expect(provider.fetch()).resolves.toEqual({ token: "AVAX", address: NODE, commission: 2, apy: 7 });
		expect(post).toHaveBeenCalledWith(
			"https://example.invalid/ext/bc/P",
			expect.objectContaining({ method: "platform.getCurrentValidators", params: { nodeIDs: [NODE] } }),
			expect.objectContaining({ timeout: 1000 }),
		);
	});

	test("annualises the reward over the validation period", async () => {
		const halfYear = { ...validator, endTime: String(1700000000 + YEAR / 2), potentialReward: "70000000000" };
		post.mockResolvedValue({ data: { result: { validators: [halfYear] } } });
		await expect(provider.fetch()).resolves.toMatchObject({ apy: 7 });
	});

	test("falls back to stakeAmount when weight is absent", async () => {
		const { weight, ...legacy } = validator;
		post.mockResolvedValue({ data: { result: { validators: [{ ...legacy, stakeAmount: weight }] } } });
		await expect(provider.fetch()).resolves.toMatchObject({ apy: 7 });
	});

	test("throws UpstreamError when the request fails", async () => {
		post.mockRejectedValue(new Error("timeout of 1000ms exceeded"));
		await expect(provider.fetch()).rejects.toBeInstanceOf(UpstreamError);
	});

	test("throws UpstreamError on a JSON-RPC error", async () => {
		post.mockResolvedValue({ data: { error: { message: "bad request" } } });
		await expect(provider.fetch()).rejects.toBeInstanceOf(UpstreamError);
	});

	test("throws UpstreamError when the node is not a current validator", async () => {
		post.mockResolvedValue({ data: { result: { validators: [] } } });
		await expect(provider.fetch()).rejects.toThrow("not a current P-Chain validator");
	});

	test("throws UpstreamError on malformed numbers", async () => {
		post.mockResolvedValue({ data: { result: { validators: [{ ...validator, potentialReward: "abc" }] } } });
		await expect(provider.fetch()).rejects.toBeInstanceOf(UpstreamError);
	});
});
