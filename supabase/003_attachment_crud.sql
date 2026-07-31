-- =========================================================
-- Migration: attachment CRUD (edit/replace + delete)
-- Run this in the Supabase SQL editor after schema.sql
-- Lets an attachment's uploader, or staff, update/replace or
-- delete it — previously only insert + select were allowed.
-- =========================================================

drop policy if exists attachments_update on ticket_attachments;
create policy attachments_update on ticket_attachments for update using (
  uploaded_by = auth.uid() or is_staff()
);

drop policy if exists attachments_delete on ticket_attachments;
create policy attachments_delete on ticket_attachments for delete using (
  uploaded_by = auth.uid() or is_staff()
);

drop policy if exists "attachment update own or staff" on storage.objects;
create policy "attachment update own or staff" on storage.objects for update using (
  bucket_id = 'ticket-attachments' and (owner = auth.uid() or is_staff())
);

drop policy if exists "attachment delete own or staff" on storage.objects;
create policy "attachment delete own or staff" on storage.objects for delete using (
  bucket_id = 'ticket-attachments' and (owner = auth.uid() or is_staff())
);
