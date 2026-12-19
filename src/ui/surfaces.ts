export type Surface = 'operations' | 'executive' | 'sales' | 'merchant'

// Staff roles that get a surface other than operations.
// Every other staff role works in operations: stock, inventory, branch,
// warehouse, finance, procurement and logistics.
const SURFACE_BY_ROLE: Record<string, Surface> = {
  'Owner / Director': 'executive',
  'General Manager': 'executive',
  'Sales Manager': 'sales',
  'Sales Officer': 'sales',
  'Customer Service Manager': 'sales',
  'Customer Service Officer': 'sales',
}

export function surfaceFor(role: string | null | undefined): Surface {
  return (role && SURFACE_BY_ROLE[role]) || 'operations'
}
