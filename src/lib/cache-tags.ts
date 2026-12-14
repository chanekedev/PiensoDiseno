/**
 * Cache tags for public content read inside `'use cache'` functions.
 * The studio calls revalidateTag(tag, "max") after every write, so a published
 * edit shows on the next visit. Scheduled posts (future published_at) appear
 * when the feeds' cacheLife expires: use cacheLife("hours") on feeds.
 */
export const cacheTags = {
  /** Every public feed: home, collections, search, RSS, sitemap. */
  posts: "posts",
  post: (slug: string) => `post:${slug}`,
  tag: (slug: string) => `tag:${slug}`,
  author: (username: string) => `author:${username}`,
  /** Collections, software list. */
  taxonomy: "taxonomy",
  ads: "ads",
} as const;
