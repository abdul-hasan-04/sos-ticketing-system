-- =========================================================
-- Migration: chat message notifications + notification type
-- Run this in the Supabase SQL editor after schema.sql
-- =========================================================

-- Distinguish notification kinds so the UI can group/badge them
alter table notifications add column if not exists type text not null default 'general';
-- 'status_change' | 'assignment' | 'message' | 'general'

-- Backfill existing rows written by the earlier triggers
update notifications set type = 'status_change' where type = 'general' and body ilike 'Status changed to%';
update notifications set type = 'assignment' where type = 'general' and title ilike 'New ticket assigned%';

-- Update the status-change trigger to tag its notifications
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

    insert into notifications (user_id, ticket_id, title, body, type)
      values (
        new.created_by,
        new.id,
        'Ticket ' || new.ticket_number || ' updated',
        'Status changed to ' || new.status,
        'status_change'
      );

    insert into audit_logs (actor_id, action, entity_type, entity_id, metadata)
      values (auth.uid(), 'ticket.status_changed', 'ticket', new.id,
        jsonb_build_object('from', old.status, 'to', new.status));
  end if;
  return new;
end;
$$;

create or replace function on_ticket_assigned()
returns trigger language plpgsql as $$
begin
  if new.assigned_to is not null and (old.assigned_to is distinct from new.assigned_to) then
    insert into notifications (user_id, ticket_id, title, body, type)
      values (new.assigned_to, new.id, 'New ticket assigned: ' || new.ticket_number, new.title, 'assignment');
  end if;
  return new;
end;
$$;

-- New: notify the *other* party whenever a chat message is posted.
-- Internal notes only ever reach staff, so they never notify the employee.
create or replace function on_ticket_message_notify()
returns trigger language plpgsql as $$
declare
  t tickets%rowtype;
  sender_name text;
  recipient uuid;
begin
  select * into t from tickets where id = new.ticket_id;
  select full_name into sender_name from profiles where id = new.sender_id;

  -- message from the reporter -> notify whoever is assigned (if anyone)
  if new.sender_id = t.created_by then
    recipient := t.assigned_to;
  else
    -- message from staff -> notify the reporter, unless it's an internal note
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
end;
$$;

drop trigger if exists trg_ticket_message_notify on ticket_messages;
create trigger trg_ticket_message_notify
  after insert on ticket_messages
  for each row execute function on_ticket_message_notify();
