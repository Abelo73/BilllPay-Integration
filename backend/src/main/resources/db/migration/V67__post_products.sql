-- A channel post is also a shop item (sold by Sodo Gebeya itself). channel_posts.product_id links the two.
-- Deleting a post hides its item instead of deleting it (orders and reports keep their history).
ALTER TABLE channel_posts ADD COLUMN product_id BIGINT REFERENCES products (id) ON DELETE SET NULL;
CREATE INDEX channel_posts_product_idx ON channel_posts (product_id);
