import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getBlogPost } from '#lib/server/blog.ts';

// Rendered per request like /releases and /roadmap, so canonical URLs use the real
// origin; the post itself comes from content/blog in the repository.
export const prerender = false;

export const load: PageServerLoad = ({ params }) => {
	const post = getBlogPost(params.slug);
	if (!post) error(404, 'Blog post not found');
	return { post };
};
