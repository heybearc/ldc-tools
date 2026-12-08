/** Full admins can delete chats and manage the group archive. Read-only admins cannot. */
export function canManageChats(role?: string | null, adminLevel?: string | null) {
  const level = (adminLevel || '').toUpperCase();
  if (level === 'READ_ONLY_ADMIN') return false;
  const normalized = (role || '').toUpperCase();
  return normalized === 'ADMIN'
    || normalized === 'SUPER_ADMIN'
    || level === 'ADMIN'
    || level === 'SUPER_ADMIN';
}
