-- Links each sign-in to its E-Board profile. First create the four users under Authentication, Users.
-- Then put their emails below IN THE SUPABASE SQL EDITOR and run it. Do not commit real emails: this repository is public.
-- Run it again if you ever delete and re-create a user.

insert into litc.members (member, user_id)
select m.member, u.id
from (values
  ('rob',    'rob@example.com'),
  ('maria',  'maria@example.com'),
  ('brian',  'brian@example.com'),
  ('arturo', 'arturo@example.com')
) as m (member, email)
join auth.users u on lower(u.email) = lower(m.email)
on conflict (member) do update set user_id = excluded.user_id;

-- Should list all four. A missing name means its email does not match a user.
select m.member, u.email from litc.members m join auth.users u on u.id = m.user_id order by 1;
