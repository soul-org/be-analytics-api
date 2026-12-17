import type { Staker } from "../staking.interface";
import type { StakingDataProvider } from "./provider.interface";

/**
 * Fixed values for a token that has no live source yet. Kept so the API shape doesn't change
 * while that token's provider is built. Remove once every token reads live data.
 */
export class StaticProvider implements StakingDataProvider {
	constructor(private readonly staker: Staker) {}

	get token(): string {
		return this.staker.token;
	}

	async fetch(): Promise<Staker> {
		return { ...this.staker };
	}
}
