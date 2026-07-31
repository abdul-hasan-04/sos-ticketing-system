// Notifications now live in a single shared provider (see
// src/context/NotificationsContext.jsx) so every component reads from one
// realtime subscription instead of each opening its own — this file is kept
// so existing imports (`../hooks/useNotifications`) don't need to change.
export { useNotifications } from '../context/NotificationsContext'
