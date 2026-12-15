interface Entry<T> {
	value: T;
	expiresAt: number;
}

/**
 * Small in-memory TTL cache. When a refresh fails, the last good value is served (stale-on-error),
 * so a short upstream outage doesn't take the API down. With no good value yet, the error is thrown.
 */
export class TtlCache<T> {
	private readonly entries = new Map<string, Entry<T>>();

	constructor(
		private readonly ttlMs: number,
		private readonly now: () => number = Date.now,
	) {}

	async get(key: string, load: () => Promise<T>): Promise<T> {
		const entry = this.entries.get(key);
		if (entry && entry.expiresAt > this.now()) {
			return entry.value;
		}
		try {
			const value = await load();
			this.entries.set(key, { value, expiresAt: this.now() + this.ttlMs });
			return value;
		} catch (e) {
			if (entry) {
				return entry.value;
			}
			throw e;
		}
	}

	clear(): void {
		this.entries.clear();
	}
}
