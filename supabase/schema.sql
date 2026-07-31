-- =========================================================
-- SOS Hospital Ticket Management System — Supabase schema
-- Run in the Supabase SQL editor (or via `supabase db push`)
-- =========================================================

create extension if not exists "uuid-ossp";

-- ---------- ENUMS ----------
create type user_role as enum ('admin', 'technician', 'employee');
create type ticket_status as enum ('new','assigned','diagnosing','repairing','testing','resolved','closed');
create type ticket_priority as enum ('low','medium','high','critical');

-- ---------- CORE TABLES ----------

create table departments (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  created_at timestamptz not null default now()
);

create table sections (
  id uuid primary key default uuid_generate_v4(),
  department_id uuid not null references departments(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now(),
  unique (department_id, name)
);

create table issue_categories (
  id uuid primary key default uuid_generate_v4(),
  name text not null unique,
  description text,
  created_at timestamptz not null default now()
);

-- profiles mirrors auth.users, adds hospital-specific fields
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null unique,
  role user_role not null default 'employee',
  department_id uuid references departments(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  phone text,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table equipment (
  id uuid primary key default uuid_generate_v4(),
  asset_tag text unique,
  name text not null,
  type text not null, -- e.g. PC, Printer, Router, Mobile
  department_id uuid references departments(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  serial_number text,
  purchase_date date,
  status text not null default 'active', -- active, in_repair, retired
  created_at timestamptz not null default now()
);

create table tickets (
  id uuid primary key default uuid_generate_v4(),
  ticket_number text not null unique, -- human-readable, e.g. SOS-000123
  title text not null,
  description text not null,
  category_id uuid references issue_categories(id) on delete set null,
  department_id uuid references departments(id) on delete set null,
  section_id uuid references sections(id) on delete set null,
  equipment_id uuid references equipment(id) on delete set null,
  status ticket_status not null default 'new',
  priority ticket_priority not null default 'medium',
  created_by uuid not null references profiles(id) on delete cascade,
  assigned_to uuid references profiles(id) on delete set null,
  resolution_notes text,
  is_recurring boolean not null default false,
  recurrence_of uuid references tickets(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz,
  closed_at timestamptz
);

create index tickets_status_idx on tickets(status);
create index tickets_created_by_idx on tickets(created_by);
create index tickets_assigned_to_idx on tickets(assigned_to);
create index tickets_department_idx on tickets(department_id);

create table ticket_status_history (
  id uuid primary key default uuid_generate_v4(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  from_status ticket_status,
  to_status ticket_status not null,
  changed_by uuid references profiles(id) on delete set null,
  note text,
  created_at timestamptz not null default now()
);

create table ticket_messages (
  id uuid primary key default uuid_generate_v4(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  sender_id uuid not null references profiles(id) on delete cascade,
  body text not null,
  is_internal_note boolean not null default false, -- technician/admin-only notes
  created_at timestamptz not null default now()
);

create table ticket_attachments (
  id uuid primary key default uuid_generate_v4(),
  ticket_id uuid not null references tickets(id) on delete cascade,
  uploaded_by uuid not null references profiles(id) on delete cascade,
  file_path text not null, -- path within the `ticket-attachments` storage bucket
  file_name text not null,
  file_size int,
  mime_type text,
  created_at timestamptz not null default now()
);

create table notifications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references profiles(id) on delete cascade,
  ticket_id uuid references tickets(id) on delete cascade,
  title text not null,
  body text,
  type text not null default 'general', -- 'status_change' | 'assignment' | 'message' | 'general'
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table audit_logs (
  id uuid primary key default uuid_generate_v4(),
  actor_id uuid references profiles(id) on delete set null,
  action text not null, -- e.g. 'ticket.status_changed', 'user.created'
  entity_type text not null,
  entity_id uuid,
  metadata jsonb,
  created_at timestamptz not null default now()
);

-- ---------- HELPERS ----------

create or replace function current_role_is(role_name user_role)
returns boolean language sql stable as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role = role_name
  );
$$;

create or replace function is_staff() -- admin or technician
returns boolean language sql stable as $$
  select exists (
    select 1 from profiles where id = auth.uid() and role in ('admin','technician')
  );
$$;

create or replace function next_ticket_number()
returns text language plpgsql as $$
declare
  seq_val int;
begin
  select coalesce(max(cast(split_part(ticket_number, '-', 2) as int)), 0) + 1
    into seq_val from tickets;
  return 'SOS-' || lpad(seq_val::text, 6, '0');
end;
$$;

create or replace function set_ticket_number()
returns trigger language plpgsql as $$
begin
  if new.ticket_number is null then
    new.ticket_number := next_ticket_number();
  end if;
  return new;
end;
$$;

create trigger trg_set_ticket_number
  before insert on tickets
  for each row execute function set_ticket_number();

create or replace function touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_tickets_touch
  before update on tickets
  for each row execute function touch_updated_at();

-- Log every status transition + notify the relevant people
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

create trigger trg_ticket_status_change
  before update on tickets
  for each row execute function on_ticket_status_change();

-- Notify the assigned technician when a ticket is (re)assigned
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

create trigger trg_ticket_assigned
  after update on tickets
  for each row execute function on_ticket_assigned();

-- Notify the *other* party whenever a chat message is posted.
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

create trigger trg_ticket_message_notify
  after insert on ticket_messages
  for each row execute function on_ticket_message_notify();

-- New ticket -> alert all staff (technicians + admins)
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

create trigger trg_ticket_created_notify
  after insert on tickets
  for each row execute function on_ticket_created_notify();

-- Flag recurring problems: same equipment + category reopened within 30 days
create or replace function detect_recurrence()
returns trigger language plpgsql as $$
declare
  prior_ticket uuid;
begin
  if new.equipment_id is not null then
    select id into prior_ticket from tickets
      where equipment_id = new.equipment_id
        and category_id = new.category_id
        and id <> new.id
        and created_at > now() - interval '30 days'
      order by created_at desc limit 1;
    if prior_ticket is not null then
      new.is_recurring := true;
      new.recurrence_of := prior_ticket;
    end if;
  end if;
  return new;
end;
$$;

create trigger trg_detect_recurrence
  before insert on tickets
  for each row execute function detect_recurrence();

-- ---------- ROW LEVEL SECURITY ----------

alter table profiles enable row level security;
alter table departments enable row level security;
alter table sections enable row level security;
alter table issue_categories enable row level security;
alter table equipment enable row level security;
alter table tickets enable row level security;
alter table ticket_status_history enable row level security;
alter table ticket_messages enable row level security;
alter table ticket_attachments enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;

-- profiles: everyone can read active staff directory; only admin can write; users can update their own basic fields
create policy profiles_select on profiles for select using (true);
create policy profiles_update_self on profiles for update using (id = auth.uid());
create policy profiles_admin_write on profiles for insert with check (current_role_is('admin'));
create policy profiles_admin_update on profiles for update using (current_role_is('admin'));
create policy profiles_admin_delete on profiles for delete using (current_role_is('admin'));

-- reference data: readable by all authenticated users, writable by admin only
create policy departments_select on departments for select using (auth.role() = 'authenticated');
create policy departments_admin_write on departments for insert with check (current_role_is('admin'));
create policy departments_admin_update on departments for update using (current_role_is('admin'));
create policy departments_admin_delete on departments for delete using (current_role_is('admin'));

create policy sections_select on sections for select using (auth.role() = 'authenticated');
create policy sections_admin_write on sections for insert with check (current_role_is('admin'));
create policy sections_admin_update on sections for update using (current_role_is('admin'));
create policy sections_admin_delete on sections for delete using (current_role_is('admin'));

create policy categories_select on issue_categories for select using (auth.role() = 'authenticated');
create policy categories_admin_write on issue_categories for insert with check (current_role_is('admin'));
create policy categories_admin_update on issue_categories for update using (current_role_is('admin'));
create policy categories_admin_delete on issue_categories for delete using (current_role_is('admin'));

create policy equipment_select on equipment for select using (auth.role() = 'authenticated');
create policy equipment_admin_write on equipment for insert with check (current_role_is('admin'));
create policy equipment_admin_update on equipment for update using (is_staff());
create policy equipment_admin_delete on equipment for delete using (current_role_is('admin'));

-- tickets: employees see their own; technicians see assigned + unassigned; admins see all
create policy tickets_select on tickets for select using (
  created_by = auth.uid()
  or assigned_to = auth.uid()
  or is_staff()
);
create policy tickets_insert on tickets for insert with check (created_by = auth.uid());
create policy tickets_update on tickets for update using (
  created_by = auth.uid() or is_staff()
);
create policy tickets_delete on tickets for delete using (current_role_is('admin'));

create policy history_select on ticket_status_history for select using (
  exists (select 1 from tickets t where t.id = ticket_id
    and (t.created_by = auth.uid() or t.assigned_to = auth.uid() or is_staff()))
);
create policy history_insert on ticket_status_history for insert with check (is_staff());

-- messages: internal notes hidden from employees
create policy messages_select on ticket_messages for select using (
  exists (select 1 from tickets t where t.id = ticket_id and (t.created_by = auth.uid() or t.assigned_to = auth.uid() or is_staff()))
  and (is_internal_note = false or is_staff())
);
create policy messages_insert on ticket_messages for insert with check (
  sender_id = auth.uid()
  and exists (select 1 from tickets t where t.id = ticket_id and (t.created_by = auth.uid() or t.assigned_to = auth.uid() or is_staff()))
  and (is_internal_note = false or is_staff())
);

create policy attachments_select on ticket_attachments for select using (
  exists (select 1 from tickets t where t.id = ticket_id and (t.created_by = auth.uid() or t.assigned_to = auth.uid() or is_staff()))
);
create policy attachments_insert on ticket_attachments for insert with check (
  uploaded_by = auth.uid()
  and exists (select 1 from tickets t where t.id = ticket_id and (t.created_by = auth.uid() or t.assigned_to = auth.uid() or is_staff()))
);
create policy attachments_update on ticket_attachments for update using (
  uploaded_by = auth.uid() or is_staff()
);
create policy attachments_delete on ticket_attachments for delete using (
  uploaded_by = auth.uid() or is_staff()
);

create policy notifications_select on notifications for select using (user_id = auth.uid());
create policy notifications_update on notifications for update using (user_id = auth.uid());
create policy notifications_insert on notifications for insert with check (true);

create policy audit_select on audit_logs for select using (current_role_is('admin'));
create policy audit_insert on audit_logs for insert with check (true);

-- ---------- REALTIME ----------
alter publication supabase_realtime add table tickets;
alter publication supabase_realtime add table ticket_messages;
alter publication supabase_realtime add table ticket_status_history;
alter publication supabase_realtime add table notifications;

-- ---------- STORAGE ----------
insert into storage.buckets (id, name, public) values ('ticket-attachments', 'ticket-attachments', false)
  on conflict (id) do nothing;

create policy "attachment read for participants" on storage.objects for select using (
  bucket_id = 'ticket-attachments'
);
create policy "attachment upload for authenticated" on storage.objects for insert with check (
  bucket_id = 'ticket-attachments' and auth.role() = 'authenticated'
);
create policy "attachment update own or staff" on storage.objects for update using (
  bucket_id = 'ticket-attachments' and (owner = auth.uid() or is_staff())
);
create policy "attachment delete own or staff" on storage.objects for delete using (
  bucket_id = 'ticket-attachments' and (owner = auth.uid() or is_staff())
);

-- ---------- HANDLE NEW AUTH USER ----------
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, email, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', new.email), new.email, 'employee');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- New employee signup -> alert admins so accounts/roles get set promptly.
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
  raise warning 'on_new_user_notify failed: %', sqlerrm;
  return new;
end;
$$;

create trigger trg_new_user_notify
  after insert on profiles
  for each row execute function on_new_user_notify();

-- ---------- SEED DATA ----------
insert into departments (name) values
  ('Maternity'), ('Pediatric'), ('Laboratory'), ('Pharmacy'), ('Nutrition'),
  ('Newborn'), ('MCH'), ('Admin Office'), ('University College'), ('The Village')
on conflict do nothing;

insert into sections (department_id, name)
  select d.id, s.name from departments d,
    (values
      ('Maternity','Delivery'), ('Maternity','OT'), ('Maternity','Reception'),
      ('Maternity','Doctor'), ('Maternity','Antenatal Care'), ('Maternity','Postnatal Care'),
      ('Pediatric','OPD Section'), ('Pediatric','IPD Section'), ('Pediatric','SC Section'),
      ('Nutrition','Nutrition Office'),
      ('Admin Office','Hospital Director'), ('Admin Office','HR Office'),
      ('Admin Office','HMIS Office'), ('Admin Office','Administrator Office')
    ) as s(dept_name, name)
  where d.name = s.dept_name
on conflict do nothing;

insert into issue_categories (name) values
  ('Printer Issue'), ('Network Issue'), ('System Issue'), ('Password Issue'),
  ('Cable Issue'), ('Email Issue'), ('PC Issue'), ('Mobile Issue')
on conflict do nothing;
