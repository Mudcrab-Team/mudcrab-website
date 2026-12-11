const rules = new Intl.PluralRules('en-US');

/** Picks the singular or plural noun for `n` using the locale's plural rules. */
export function plural(n: number, one: string, other: string): string {
	return rules.select(n) === 'one' ? one : other;
}
