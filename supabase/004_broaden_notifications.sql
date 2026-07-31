-- =========================================================
-- Migration: broaden notification coverage
-- Run this in the Supabase SQL editor after 002/003.
-- Adds notifications for events that previously produced none:
--   - a new ticket is created  -> notify every technician + admin
--   - a new employee signs up  -> notify every admin
-- =========================================================

-- New ticket -> alert all staff (technicians + admins) so the unassigned
-- queue doesn't sit silently until someone happens to check it.
create or replace function on_ticket_created_notify()
returns trigger language plpgsql as $$
declare
  staff record;
  reporter_name text;
begin
  select full_name into reporter_name from profiles where id = new.created_by;

  for staff in select id from profiles where role in ('admin','technician') and is_active loop
    insert into notifications (user_id, ticket_id, title, body, type)
      values (
        staff.id,
        new.id,
        'New ticket: ' || new.ticket_number,
        coalesce(reporter_name, 'Someone') || ' reported: ' || left(new.title, 120),
        'new_ticket'
      );
  end loop;

  return new;
end;
$$;

drop trigger if exists trg_ticket_created_notify on tickets;
create trigger trg_ticket_created_notify
  after insert on tickets
  for each row execute function on_ticket_created_notify();

-- New employee signup -> alert admins so accounts/roles get set promptly.
create or replace function on_new_user_notify()
returns trigger language plpgsql security definer as $$
declare
  admin record;
begin
  for admin in select id from profiles where role = 'admin' loop
    insert into notifications (user_id, title, body, type)
      values (
        admin.id,
        'New account: ' || new.full_name,
        new.email || ' signed up as ' || new.role,
        'new_user'
      );
  end loop;
  return new;
end;
$$;

drop trigger if exists trg_new_user_notify on profiles;
create trigger trg_new_user_notify
  after insert on profiles
  for each row execute function on_new_user_notify();
