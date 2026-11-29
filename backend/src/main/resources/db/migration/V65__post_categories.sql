-- Channel post categories (the posts page filters by one of a fixed list; see ChannelPostController.CATEGORIES).
-- Existing posts stay uncategorised and still show under "All".
ALTER TABLE channel_posts ADD COLUMN category TEXT;
CREATE INDEX channel_posts_category_idx ON channel_posts (category, id DESC);
