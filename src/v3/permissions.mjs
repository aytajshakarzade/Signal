// Signal Studio 3.0 — workspace roles and permission matrix.
// The server is the source of truth: every v3 endpoint calls `can()` before it
// touches a workspace resource. The frontend only mirrors these values to hide
// controls; hiding a button is never treated as authorization.

export const PERMISSIONS = Object.freeze([
  'workspace.manage',      // rename workspace, change account type
  'members.manage',        // invite / remove members
  'members.view',
  'permissions.manage',    // change member roles
  'clients.manage',        // create / edit / archive clients
  'clients.access_all',    // see every client of the workspace
  'social.connect',        // connect / disconnect / sync social accounts
  'social.view',
  'content.create',
  'content.edit',
  'content.approve',
  'content.view',
  'ai.use',
  'reports.view',
  'credits.view',
  'billing.view',
  'activity.view'
]);

const ALL = new Set(PERMISSIONS);
const without = (...names) => new Set([...ALL].filter(p => !names.includes(p)));

// Existing 2.0 roles (owner/admin/editor/viewer) are preserved with the same
// meaning. Manager and Content Creator are added as user-facing roles that map
// onto the same permission vocabulary.
export const ROLE_PERMISSIONS = Object.freeze({
  owner: ALL,
  admin: without('billing.view'),
  manager: new Set(['members.view', 'clients.manage', 'clients.access_all', 'social.connect', 'social.view', 'content.create', 'content.edit', 'content.approve', 'content.view', 'ai.use', 'reports.view', 'credits.view', 'activity.view']),
  editor: new Set(['members.view', 'social.view', 'content.create', 'content.edit', 'content.view', 'ai.use', 'reports.view']),
  content_creator: new Set(['social.view', 'content.create', 'content.view', 'ai.use', 'reports.view']),
  viewer: new Set(['social.view', 'content.view', 'reports.view'])
});

export const ROLES = Object.freeze(Object.keys(ROLE_PERMISSIONS));
export const ASSIGNABLE_ROLES = Object.freeze(ROLES.filter(role => role !== 'owner'));
// Role rank prevents an admin from promoting someone to (or demoting) an equal/higher role.
export const ROLE_RANK = Object.freeze({ owner: 100, admin: 80, manager: 60, editor: 40, content_creator: 30, viewer: 10 });

export function permissionsFor(role) { return [...(ROLE_PERMISSIONS[role] || [])].sort(); }
export function roleCan(role, permission) { return Boolean(ROLE_PERMISSIONS[role]?.has(permission)); }

// Account types chosen at registration (profileType) map to two experiences.
// `company` is a business team and uses the team experience without forcing a
// client model; `agency` manages multiple clients.
export function accountTypeFor(profileType) {
  if (profileType === 'agency') return 'agency';
  if (profileType === 'company') return 'business';
  return 'individual';
}
export function isTeamAccountType(type) { return type === 'agency' || type === 'business'; }
