import type { PageServerLoad } from './$types';
import { cached } from '$lib/server/cache';

export type KanbanCard = {
	id: number;
	number: number;
	title: string;
	url: string;
	type: 'Issue' | 'PullRequest' | 'DraftIssue';
	state: string;
	status: 'To do' | 'In progress' | 'In Review' | 'Merge Ready' | 'Done' | 'Backlog';
	updatedAt: string;
	repository: string;
};

export type KanbanColumn = {
	id: string;
	name: string;
	cards: KanbanCard[];
	/** Items in this column on GitHub; the page payload only carries the first ones. */
	total: number | null;
};

export const prerender = false;

async function loadBoard(fetch: typeof globalThis.fetch, token?: string): Promise<KanbanColumn[]> {
	const headers: Record<string, string> = {
		'User-Agent': 'Mudcrab-Website (+https://github.com/Mudcrab-Team/mudcrab)',
		Accept: 'text/html,application/xhtml+xml'
	};
	if (token) {
		headers.Authorization = `Bearer ${token}`;
	}
	const res = await fetch('https://github.com/orgs/Mudcrab-Team/projects/1', { headers });

	if (!res.ok) {
		throw new Error(`GitHub responded with HTTP ${res.status}`);
	}

	const html = await res.text();
	const match = html.match(
		/<script type="application\/json" id="memex-paginated-items-data">([\s\S]*?)<\/script>/
	);

	if (!match) {
		throw new Error('Unable to find project payload in GitHub response');
	}

	const data = JSON.parse(match[1]);

	// Extract status options from column definitions
	const statusIdToName = new Map<string, KanbanCard['status']>();
	statusIdToName.set('f75ad846', 'To do');
	statusIdToName.set('47fc9ee4', 'In progress');
	statusIdToName.set('1c9054e8', 'In Review');
	statusIdToName.set('c6789d20', 'Merge Ready');
	statusIdToName.set('98236657', 'Done');

	const columnsMatch = html.match(
		/<script type="application\/json" id="memex-columns-data">([\s\S]*?)<\/script>/
	);
	if (columnsMatch) {
		try {
			const cols = JSON.parse(columnsMatch[1]);
			const statusCol = cols.find((c: { name: string }) => c.name === 'Status');
			for (const opt of statusCol?.settings?.options || []) {
				if (opt.id && opt.name) {
					statusIdToName.set(opt.id, opt.name as KanbanCard['status']);
				}
			}
		} catch (e) {
			console.warn('Failed to parse memex-columns-data:', e);
		}
	}

	const columnDefs: { name: KanbanCard['status']; id: string }[] = [
		{ id: 'todo', name: 'To do' },
		{ id: 'in-progress', name: 'In progress' },
		{ id: 'in-review', name: 'In Review' },
		{ id: 'merge-ready', name: 'Merge Ready' },
		{ id: 'done', name: 'Done' }
	];

	const columnsMap = new Map<string, KanbanCard[]>();
	for (const col of columnDefs) {
		columnsMap.set(col.name, []);
	}

	const totals = new Map<string, number>();
	for (const group of data.groups?.nodes || []) {
		const name = statusIdToName.get(group.groupMetadata?.id);
		if (name && typeof group.totalCount?.value === 'number')
			totals.set(name, group.totalCount.value);
	}

	for (const group of data.groupedItems || []) {
		for (const node of group.nodes || []) {
			const statusCol = node.memexProjectColumnValues?.find(
				(c: { memexProjectColumnId: string }) => c.memexProjectColumnId === 'Status'
			);
			const statusId = statusCol?.value?.id;
			const status = statusId ? statusIdToName.get(statusId) : undefined;
			if (!status) continue;

			const targetList = columnsMap.get(status);
			if (!targetList) continue;

			const titleCol = node.memexProjectColumnValues?.find(
				(c: { memexProjectColumnId: string }) => c.memexProjectColumnId === 'Title'
			);
			const repoCol = node.memexProjectColumnValues?.find(
				(c: { memexProjectColumnId: string }) => c.memexProjectColumnId === 'Repository'
			);

			const rawTitle = titleCol?.value?.title?.raw || 'Untitled';
			const itemNumber = titleCol?.value?.number || 0;
			const itemUrl =
				node.content?.url ||
				(repoCol?.value?.nameWithOwner
					? `https://github.com/${repoCol.value.nameWithOwner}/${node.contentType === 'PullRequest' ? 'pull' : 'issues'}/${itemNumber}`
					: `https://github.com/Mudcrab-Team/mudcrab/issues/${itemNumber}`);

			targetList.push({
				id: node.id || itemNumber,
				number: itemNumber,
				title: rawTitle,
				url: itemUrl,
				type: (node.contentType as KanbanCard['type']) || 'Issue',
				state: node.state || 'open',
				status,
				updatedAt: node.updatedAt || new Date().toISOString(),
				repository: repoCol?.value?.nameWithOwner || 'Mudcrab-Team/mudcrab'
			});
		}
	}

	for (const cards of columnsMap.values()) {
		cards.sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt));
	}

	const columns: KanbanColumn[] = columnDefs.map((col) => ({
		id: col.id,
		name: col.name,
		cards: columnsMap.get(col.name) || [],
		total: totals.get(col.name) ?? null
	}));
	return columns;
}

const PROJECT_URL = 'https://github.com/orgs/Mudcrab-Team/projects/1';

export const load: PageServerLoad = async ({ fetch, setHeaders, platform }) => {
	const token = platform?.env?.GITHUB_TOKEN;
	const board = await cached('board', 10 * 60_000, () => loadBoard(fetch, token), {
		waitUntil: platform?.ctx?.waitUntil?.bind(platform.ctx),
		caches: platform?.caches
	});
	// Cache on Cloudflare CDN for 5 minutes, client for 1 minute, only when the board is current
	setHeaders({
		'cache-control': board && !board.stale ? 'public, max-age=60, s-maxage=300' : 'no-store'
	});
	if (board) {
		return {
			columns: board.value,
			savedAt: board.stale ? new Date(board.savedAt).toISOString() : null,
			projectUrl: PROJECT_URL
		};
	}
	// Never invent board items: show empty columns and let the page link to GitHub.
	return {
		columns: [
			{ id: 'todo', name: 'To do', cards: [], total: null },
			{ id: 'in-progress', name: 'In progress', cards: [], total: null },
			{ id: 'in-review', name: 'In Review', cards: [], total: null },
			{ id: 'merge-ready', name: 'Merge Ready', cards: [], total: null },
			{ id: 'done', name: 'Done', cards: [], total: null }
		] satisfies KanbanColumn[],
		savedAt: null,
		projectUrl: PROJECT_URL,
		error: 'The live project board couldn’t be loaded from GitHub right now.'
	};
};
