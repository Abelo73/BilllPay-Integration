-- Looks: outfit photos posted by staff (Admin -> Looks), shown on /looks by style group.
-- A look can link to one shop item ("shop the look").
CREATE TABLE looks (
    id          BIGSERIAL PRIMARY KEY,
    title       VARCHAR(200) NOT NULL,
    caption     TEXT,
    style       VARCHAR(20) NOT NULL,
    product_id  BIGINT REFERENCES products (id) ON DELETE SET NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX looks_style_idx ON looks (style, id DESC);
CREATE INDEX looks_created_idx ON looks (id DESC);

CREATE TABLE look_images (
    id        BIGSERIAL PRIMARY KEY,
    look_id   BIGINT NOT NULL REFERENCES looks (id) ON DELETE CASCADE,
    position  INT NOT NULL,
    image_key VARCHAR(300) NOT NULL
);
CREATE INDEX look_images_look_idx ON look_images (look_id, position);
