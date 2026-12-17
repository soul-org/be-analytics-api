# analytics-api

NodeJS Express server side REST API application. The service exposes following two API

## GET /api/stake

The staking validators API (`GET /api/stake`) is responsible for getting price staking node/validator information for all tokens. This API will rely on Staking Rewards API to get the details.

### response payload

```json
 [
 {
  "token": "MATIC",
  "validators": [{
   "address": "0x01",
   "commission": 5,
   "apy": 10
  }]
 },
 {
  "token": "AVAX",
  "validators": [{
   "address": "0x01",
   "commission": 5,
   "apy": 10
  }]
 }
];

```

## GET /api/stake/{token}

The stake validator API (`GET /api/stake/{token}`) is responsible get the staking node/validator information for a specific token identified by `token`.

### response payload

```json
{
  "token": "AVAX",
  "validators": [{
   "address": "0x01",
   "commission": 5,
   "apy": 10
  }]
 }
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

> PORT=7000
