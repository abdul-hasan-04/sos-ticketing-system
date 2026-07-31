-- =========================================================
-- Migration: make signup resilient to notification failures
-- Run this in the Supabase SQL editor (safe to run any time,
-- even if 002/003/004 were already applied, or applied out
-- of order, or not applied at all).
--
-- What broke: on_new_user_notify (added in 004) inserts into
-- notifications.type, a column only added in 002. If 002 never
-- ran, or ran after 004, every signup started failing with a
-- 500 because Postgres aborted the whole transaction when the
-- notify step hit a missing column.
--
-- Fix: (1) make sure the column exists no matter what order
-- migrations were run in, and (2) wrap every notification side
-- -effect in an exception handler so a problem there can never
-- again take down account creation or ticket creation.
-- =========================================================

alter table notifications add column if not exists type text not null default 'general';

-- ---------- new user -> notify admins (never blocks signup) ----------
create or replace function on_new_user_notify()
returns trigger language plpgsql security definer as $$
declare
  admin record;
begin
  for admin in select id from profiles where role = 'admin' loop
    insert into notifications (user_id, title, body, type)
      values (admin.id, 'New account: ' || new.full_name, new.email || ' signed up as ' || new.role, 'new_user');
  end loop;
  return new;
exception when others then
  -- Never let a notification problem block account creation.
  raise warning 'on_new_user_notify failed: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_new_user_notify on profiles;
create trigger trg_new_user_notify
  after insert on profiles
  for each row execute function on_new_user_notify();

-- ---------- new ticket -> notify staff (never blocks ticket creation) ----------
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
exception when others then
  raise warning 'on_ticket_created_notify failed: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_ticket_created_notify on tickets;
create trigger trg_ticket_created_notify
  after insert on tickets
  for each row execute function on_ticket_created_notify();

-- ---------- chat message -> notify the other party (never blocks sending) ----------
create or replace function on_ticket_message_notify()
returns trigger language plpgsql as $$
declare
  t tickets%rowtype;
  sender_name text;
  recipient uuid;
begin
  select * into t from tickets where id = new.ticket_id;
  select full_name into sender_name from profiles where id = new.sender_id;

  if new.sender_id = t.created_by then
    recipient := t.assigned_to;
  else
    if new.is_internal_note then
      recipient := null;
    else
      recipient := t.created_by;
    end if;
  end if;

  if recipient is not null and recipient <> new.sender_id then
    insert into notifications (user_id, ticket_id, title, body, type)
      values (
        recipient,
        t.id,
        sender_name || ' replied on ' || t.ticket_number,
        left(new.body, 140),
        'message'
      );
  end if;

  return new;
exception when others then
  raise warning 'on_ticket_message_notify failed: %', sqlerrm;
  return new;
end;
$$;

drop trigger if exists trg_ticket_message_notify on ticket_messages;
create trigger trg_ticket_message_notify
  after insert on ticket_messages
  for each row execute function on_ticket_message_notify();

-- ---------- status change -> notify reporter (never blocks the status update) ----------
create or replace function on_ticket_status_change()
returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and old.status is distinct from new.status then
    insert into ticket_status_history (ticket_id, from_status, to_status, changed_by)
      values (new.id, old.status, new.status, auth.uid());

    if new.status = 'resolved' then
      new.resolved_at := now();
    elsif new.status = 'closed' then
      new.closed_at := now();
    end if;

    begin
      insert into notifications (user_id, ticket_id, title, body, type)
        values (
          new.created_by,
          new.id,
          'Ticket ' || new.ticket_number || ' updated',
          'Status changed to ' || new.status,
          'status_change'
        );
    exception when others then
      raise warning 'status_change notification failed: %', sqlerrm;
    end;

    insert into audit_logs (actor_id, action, entity_type, entity_id, metadata)
      values (auth.uid(), 'ticket.status_changed', 'ticket', new.id,
        jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return new;
end;
$$;

-- ---------- assignment -> notify technician (never blocks the assignment) ----------
create or replace function on_ticket_assigned()
returns trigger language plpgsql as $$
begin
  if new.assigned_to is not null and (old.assigned_to is distinct from new.assigned_to) then
    begin
      insert into notifications (user_id, ticket_id, title, body, type)
        values (new.assigned_to, new.id, 'New ticket assigned: ' || new.ticket_number, new.title, 'assignment');
    exception when others then
      raise warning 'assignment notification failed: %', sqlerrm;
    end;
  end if;
  return new;
end;
$$;
