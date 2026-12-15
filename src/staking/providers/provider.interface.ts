import type { Staker } from "../staking.interface";

/**
 * A source of live data for one token's validator.
 * Providers throw an UpstreamError when the source can't be read or returns data they can't trust.
 */
export interface StakingDataProvider {
	readonly token: string;
	fetch(): Promise<Staker>;
}

export class UpstreamError extends Error {
	constructor(message: string) {
		super(message);
		this.name = "UpstreamError";
	}
}
