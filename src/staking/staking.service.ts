import { TtlCache } from "./cache";
import { type StakingConfig, loadStakingConfig } from "./config";
import { AvalancheProvider } from "./providers/avalanche.provider";
import type { StakingDataProvider } from "./providers/provider.interface";
import { StaticProvider } from "./providers/static.provider";
import type { Staker } from "./staking.interface";

/** MATIC was renamed POL; accept either name for the same token. */
const ALIASES: Record<string, string> = { POL: "MATIC" };

export const buildProviders = (config: StakingConfig): StakingDataProvider[] => [
	// Polygon has no live source yet (needs a verified Polygon staking source); see issue #4.
	new StaticProvider({
		token: "MATIC",
		address: "0xAFfb23A344B7ebdf4Ea6B5ec27ECC00D12fecd77",
		commission: 5,
		apy: 10,
	}),
	new AvalancheProvider({
		rpcUrl: config.avaxRpcUrl,
		nodeId: config.avaxNodeId,
		timeoutMs: config.upstreamTimeoutMs,
	}),
];

let providers: StakingDataProvider[] | undefined;
let cache: TtlCache<Staker> | undefined;

const state = () => {
	if (!providers || !cache) {
		const config = loadStakingConfig();
		providers = buildProviders(config);
		cache = new TtlCache<Staker>(config.cacheTtlMs);
	}
	return { providers, cache };
};

/** Replace the providers (and reset the cache). Used by tests. */
export const configure = (next: StakingDataProvider[], ttlMs = 10 * 60 * 1000): void => {
	providers = next;
	cache = new TtlCache<Staker>(ttlMs);
};

const load = (provider: StakingDataProvider): Promise<Staker> => {
	const { cache } = state();
	return cache.get(provider.token, () => provider.fetch());
};

/**
 * Service Methods
 */

export const findOne = async (token: string): Promise<Staker | undefined> => {
	const wanted = token.toUpperCase();
	const key = ALIASES[wanted] ?? wanted;
	const provider = state().providers.find((p) => p.token === key);
	return provider ? load(provider) : undefined;
};

export const findAll = async (): Promise<Staker[]> => {
	return Promise.all(state().providers.map(load));
};
