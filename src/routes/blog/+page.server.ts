import type { PageServerLoad } from './$types';
import { listBlogPosts } from '#lib/server/blog.ts';

// Rendered per request like /releases and /roadmap, so canonical URLs use the real
// origin; the posts themselves come from content/blog in the repository.
export const prerender = false;

export const load: PageServerLoad = () => {
	return { posts: listBlogPosts() };
};
