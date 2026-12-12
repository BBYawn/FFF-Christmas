-- FFF Christmas: seed data (from users.txt). Run after schema.sql.

insert into public.colors (name, hex, sort_order) values
  ('Black',  '#1c1c1e', 1),
  ('Pink',   '#f472b6', 2),
  ('Orange', '#fb923c', 3),
  ('Blue',   '#3b82f6', 4),
  ('Yellow', '#facc15', 5),
  ('Green',  '#22c55e', 6),
  ('White',  '#f5f5f4', 7),
  ('Red',    '#ef4444', 8),
  ('Brown',  '#92603a', 9),
  ('Purple', '#a855f7', 10);

insert into public.users (name, color_id, is_admin)
select v.name, c.id, v.is_admin
from (values
  ('CW',     'Black',  false),
  ('Jenna',  'Pink',   false),
  ('Martin', 'Orange', false),
  ('Bryan',  'Blue',   false),
  ('Sam',    'Yellow', true),
  ('Bianca', 'Green',  false),
  ('Steffi', 'White',  false),
  ('JJ',     'Red',    false),
  ('Gabby',  'Brown',  false),
  ('Gwendy', 'Purple', false)
) as v (name, color_name, is_admin)
join public.colors c on c.name = v.color_name;
