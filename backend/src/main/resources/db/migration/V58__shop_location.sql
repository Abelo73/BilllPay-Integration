-- "Near me": where each shop is. lat/lng is the seller's own pin (location_pinned) or, until they set one, the point of
-- their area (Admin → Areas). location_exact: the seller lets buyers see the exact spot; otherwise buyers see it
-- within about 150 m, and "just me" sellers only as their area.
ALTER TABLE shops ADD COLUMN lat DOUBLE PRECISION;
ALTER TABLE shops ADD COLUMN lng DOUBLE PRECISION;
ALTER TABLE shops ADD COLUMN location_pinned BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE shops ADD COLUMN location_exact BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE shops ADD CONSTRAINT shops_location_both CHECK ((lat IS NULL) = (lng IS NULL));
ALTER TABLE shops ADD CONSTRAINT shops_location_range CHECK (lat IS NULL OR (lat BETWEEN -90 AND 90 AND lng BETWEEN -180 AND 180));

UPDATE shops s SET lat = a.lat, lng = a.lng
FROM areas a WHERE lower(a.name) = lower(s.area) AND a.lat IS NOT NULL AND a.lng IS NOT NULL;

CREATE INDEX shops_location ON shops (lat, lng) WHERE lat IS NOT NULL;
