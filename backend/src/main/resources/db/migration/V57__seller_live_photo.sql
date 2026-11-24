-- When the profile picture was taken with the live camera on the website (not chosen from the gallery). New sellers
-- take one before their shop opens (switch "Sellers take a live photo"); the team sees it in Admin → Customers.
ALTER TABLE users ADD COLUMN avatar_live_at TIMESTAMPTZ;
