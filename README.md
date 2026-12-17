# analytics-api

NodeJS Express server side REST API application. The service exposes the following two APIs.

## GET /api/stake

Returns validator details for every supported token.

- **AVAX** is read live from the Avalanche P-Chain (`platform.getCurrentValidators`) for the configured validator.
  - `commission` is the validator's delegation fee, in percent.
  - `apy` is the validator's expected annual return, in percent: its potential reward divided by its stake, scaled from the validation period to a year. Delegators earn this less the commission.
- **MATIC** (also accepted as **POL**) still returns fixed values until a verified Polygon staking source is wired in.

Live results are cached in memory (10 minutes by default). If the chain can't be reached, the last good result is served; with no result cached yet, the API answers `503 {"error": "Staking data source unavailable"}`.

### response payload

```json
[
  { "token": "MATIC", "address": "0xAFfb23A344B7ebdf4Ea6B5ec27ECC00D12fecd77", "commission": 5, "apy": 10 },
  { "token": "AVAX", "address": "NodeID-4KXitMCoE9p2BHA6VzXtaTxLoEjNDo2Pt", "commission": 2, "apy": 7.12 }
]
```

## GET /api/stake/{token}

Returns the validator for one token (case-insensitive). An unknown token answers `404 {"error": "Not found"}`.

### response payload

```json
{ "token": "AVAX", "address": "NodeID-4KXitMCoE9p2BHA6VzXtaTxLoEjNDo2Pt", "commission": 2, "apy": 7.12 }
```

## GET /health

Liveness check (`GET /health`). Returns `200` while the process is up and does not read the staking store, so it is safe to poll often. Requests to it are left out of the access log.

### response payload

```json
{
  "status": "ok",
  "uptime": 123.45,
  "version": "1.0.0"
}
```

### monitoring on Cloud Run

The service deploys to Cloud Run as `soul-analytics-api` in `australia-southeast1` (see `cloudbuild.yml`).

1. In Cloud Monitoring, create an uptime check (HTTPS) against the service URL with path `/health`, checking every 1 minute from at least 3 regions.
2. Create an alerting policy on that uptime check that fires after 2 consecutive failures and notifies the team's chosen channel.
3. Optionally, add a liveness probe on `/health` to the service (`gcloud run services update soul-analytics-api --region australia-southeast1 --liveness-probe httpGet.path=/health`).

## technology

- NodeJs
- Typescript
- Express
- dotenv

## how to run

### development
>
> npm run dev

### production
>
> npm run

## configuration

All settings are optional; see `.env.example` for the defaults. The server refuses to start if a value is invalid.

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `7000` | HTTP port |
| `AVAX_P_CHAIN_RPC_URL` | `https://api.avax.network/ext/bc/P` | P-Chain JSON-RPC endpoint (Fuji: `https://api.avax-test.network/ext/bc/P`) |
| `AVAX_VALIDATOR_NODE_ID` | `NodeID-4KXitMCoE9p2BHA6VzXtaTxLoEjNDo2Pt` | Validator to report on |
| `STAKING_CACHE_TTL_MS` | `600000` | How long live data is cached |
| `UPSTREAM_TIMEOUT_MS` | `5000` | Timeout for each chain request |
