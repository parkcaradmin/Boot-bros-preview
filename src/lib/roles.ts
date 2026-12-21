export const DISPATCH_ROLES = ["operator", "tech", "field_tech", "admin"] as const;
export const PROPERTY_ROLES = ["property_manager", "leasing_agent", "hoa_manager"] as const;
export const ACCOUNT_ROLES = [...DISPATCH_ROLES, ...PROPERTY_ROLES] as const;

export type DispatchRole = (typeof DISPATCH_ROLES)[number];
export type PropertyRole = (typeof PROPERTY_ROLES)[number];
export type AccountRole = (typeof ACCOUNT_ROLES)[number];
export type OperatorRole = AccountRole;

export function isAccountRole(role: string | null | undefined): role is AccountRole {
  return ACCOUNT_ROLES.includes(role as AccountRole);
}

export function isOperatorRole(role: string | null | undefined): role is DispatchRole {
  return role === "operator" || role === "tech" || role === "field_tech" || role === "admin";
}

export function isFieldTech(role: string | null | undefined): boolean {
  return role === "tech" || role === "field_tech";
}

export function isPropertyRole(role: string | null | undefined): role is PropertyRole {
  return role === "property_manager" || role === "leasing_agent" || role === "hoa_manager";
}

export function canAccessDispatch(role: string | null | undefined): boolean {
  return isOperatorRole(role);
}

export function canManageDispatch(role: string | null | undefined): boolean {
  return role === "operator" || role === "admin";
}

export function canIssueBoot(role: string | null | undefined): boolean {
  return canManageDispatch(role);
}

export function canCollectOnSite(role: string | null | undefined): boolean {
  return canManageDispatch(role);
}

export function canUpdateDispatch(role: string | null | undefined): boolean {
  return canManageDispatch(role) || isFieldTech(role);
}

export function canAccessPropertyPortal(role: string | null | undefined): boolean {
  return isPropertyRole(role);
}
