import Blog from '../models/Blog.js';
import mongoose from 'mongoose';
import { presentPost } from './blogPresentation.js';

// Legacy articles without a status were already public. Never expose drafts.
export const publishedFilter = { $or: [{ status: 'published' }, { status: { $exists: false } }] };
export class BlogListingError extends Error {}
export async function getBlogListing(params = {}, { admin = false } = {}) {
  const limit = Number(params.limit || 9), page = Number(params.page || 1), cursor = params.cursor;
  if (!Number.isInteger(limit) || limit < 1 || limit > 50 || !Number.isInteger(page) || page < 1 || page > 10000) throw new BlogListingError('Use a positive page and a limit between 1 and 50.');
  if (cursor && !mongoose.isObjectIdOrHexString(cursor)) throw new BlogListingError('Invalid pagination cursor.');
  const filters = [admin ? {} : publishedFilter];
  if (params.category) filters.push({ category: String(params.category).slice(0, 60) });
  if (params.search) {
    const search = String(params.search).slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    filters.push({ $or: [{ title: { $regex: search, $options: 'i' } }, { excerpt: { $regex: search, $options: 'i' } }, { tags: { $regex: search, $options: 'i' } }] });
  }
  if (cursor) {
    const anchor = await Blog.findOne({ _id: cursor, $and: filters }).select('createdAt').maxTimeMS(3000).lean();
    if (!anchor) throw new BlogListingError('Unknown pagination cursor.');
    filters.push({ $or: [{ createdAt: { $lt: anchor.createdAt } }, { createdAt: anchor.createdAt, _id: { $lt: cursor } }] });
  }
  const query = { $and: filters };
  const docs = await Blog.find(query).sort({ createdAt: -1, _id: -1 }).skip(cursor ? 0 : (page - 1) * limit).limit(limit + 1).select('-content -aiWriter.sources').maxTimeMS(3000).lean();
  const hasNextPage = docs.length > limit;
  const posts = docs.slice(0, limit).map(presentPost);
  const total = !cursor ? await Blog.countDocuments(query).maxTimeMS(3000) : null;
  return { posts, hasNextPage, nextCursor: hasNextPage ? String(posts.at(-1)._id) : null, total, currentPage: cursor ? null : page, totalPages: total == null ? null : Math.ceil(total / limit) };
}
