export interface StakingConfig {
	avaxRpcUrl: string;
	avaxNodeId: string;
	cacheTtlMs: number;
	upstreamTimeoutMs: number;
}

const positiveInt = (value: string | undefined, fallback: number, name: string): number => {
	if (value === undefined || value === "") return fallback;
	const parsed = Number.parseInt(value, 10);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		throw new Error(`${name} must be a positive integer`);
	}
	return parsed;
};

export const loadStakingConfig = (env: NodeJS.ProcessEnv = process.env): StakingConfig => {
	const avaxRpcUrl = env.AVAX_P_CHAIN_RPC_URL || "https://api.avax.network/ext/bc/P";
	if (!/^https:\/\//.test(avaxRpcUrl)) {
		throw new Error("AVAX_P_CHAIN_RPC_URL must be an https URL");
	}
	const avaxNodeId = env.AVAX_VALIDATOR_NODE_ID || "NodeID-4KXitMCoE9p2BHA6VzXtaTxLoEjNDo2Pt";
	if (!avaxNodeId.startsWith("NodeID-")) {
		throw new Error("AVAX_VALIDATOR_NODE_ID must start with NodeID-");
	}
	return {
		avaxRpcUrl,
		avaxNodeId,
		cacheTtlMs: positiveInt(env.STAKING_CACHE_TTL_MS, 10 * 60 * 1000, "STAKING_CACHE_TTL_MS"),
		upstreamTimeoutMs: positiveInt(env.UPSTREAM_TIMEOUT_MS, 5000, "UPSTREAM_TIMEOUT_MS"),
	};
};
