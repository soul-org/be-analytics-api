import axios from "axios";
import type { Staker } from "../staking.interface";
import { type StakingDataProvider, UpstreamError } from "./provider.interface";

const SECONDS_PER_YEAR = 365 * 24 * 60 * 60;

export interface AvalancheProviderConfig {
	/** P-Chain JSON-RPC endpoint, e.g. https://api.avax.network/ext/bc/P */
	rpcUrl: string;
	/** The validator to report on, e.g. NodeID-... */
	nodeId: string;
	timeoutMs: number;
}

interface PChainValidator {
	nodeID?: string;
	startTime?: string;
	endTime?: string;
	weight?: string;
	stakeAmount?: string;
	potentialReward?: string;
	delegationFee?: string;
}

interface GetCurrentValidatorsResponse {
	result?: { validators?: PChainValidator[] };
	error?: { message?: string };
}

const toNumber = (value: string | undefined, field: string): number => {
	const parsed = Number(value);
	if (value === undefined || value === "" || !Number.isFinite(parsed)) {
		throw new UpstreamError(`P-Chain validator field ${field} is missing or not a number`);
	}
	return parsed;
};

const round2 = (value: number): number => Math.round(value * 100) / 100;

/**
 * Reads one AVAX validator straight from the Avalanche P-Chain (platform.getCurrentValidators).
 *
 * commission is the validator's delegation fee in percent.
 * apy is the validator's own expected annual return in percent: potentialReward / stake,
 * scaled from the validation period to a year. Delegators earn this less the commission.
 */
export class AvalancheProvider implements StakingDataProvider {
	readonly token = "AVAX";

	constructor(private readonly config: AvalancheProviderConfig) {}

	async fetch(): Promise<Staker> {
		let data: GetCurrentValidatorsResponse;
		try {
			const res = await axios.post<GetCurrentValidatorsResponse>(
				this.config.rpcUrl,
				{
					jsonrpc: "2.0",
					id: 1,
					method: "platform.getCurrentValidators",
					params: { nodeIDs: [this.config.nodeId] },
				},
				{ timeout: this.config.timeoutMs, headers: { "content-type": "application/json" } },
			);
			data = res.data;
		} catch (e) {
			throw new UpstreamError(`P-Chain request failed: ${(e as Error).message}`);
		}

		if (data?.error) {
			throw new UpstreamError(`P-Chain returned an error: ${data.error.message ?? "unknown"}`);
		}
		const validator = data?.result?.validators?.find((v) => v.nodeID === this.config.nodeId);
		if (!validator) {
			throw new UpstreamError(`${this.config.nodeId} is not a current P-Chain validator`);
		}

		const stake = toNumber(validator.weight ?? validator.stakeAmount, "weight");
		const reward = toNumber(validator.potentialReward, "potentialReward");
		const start = toNumber(validator.startTime, "startTime");
		const end = toNumber(validator.endTime, "endTime");
		const commission = toNumber(validator.delegationFee, "delegationFee");
		const periodSeconds = end - start;
		if (stake <= 0 || periodSeconds <= 0) {
			throw new UpstreamError("P-Chain validator has no stake or no validation period");
		}

		return {
			token: this.token,
			address: this.config.nodeId,
			commission: round2(commission),
			apy: round2((reward / stake) * (SECONDS_PER_YEAR / periodSeconds) * 100),
		};
	}
}
