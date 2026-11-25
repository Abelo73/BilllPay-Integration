-- Sodo Gebeya's own channel on the website: posts with photos, shown in a Telegram-style feed (menu: Posts).
create table channel_posts (
    id         bigserial primary key,
    title      varchar(200) not null,
    body       text,
    price      numeric(12, 2),
    sizes      varchar(200),
    phones     varchar(200),
    handle     varchar(100),
    link       varchar(300),
    footer     varchar(200),
    tags       varchar(300),
    created_at timestamptz not null default now()
);

create table channel_post_images (
    id        bigserial primary key,
    post_id   bigint not null references channel_posts (id) on delete cascade,
    position  int not null,
    image_key varchar(300) not null
);

create index channel_posts_created_idx on channel_posts (created_at desc, id desc);
create index channel_post_images_post_idx on channel_post_images (post_id, position);
