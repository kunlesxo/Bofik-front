import type { ComponentType } from 'react'
import { useOutletContext } from 'react-router-dom'

import type { StaffProfile } from '../api/profile'
import ExecutiveDashboard from '../dashboards/executive/ExecutiveDashboard'
import BranchManagerDashboard from '../dashboards/branch/BranchManagerDashboard'
import CustomerServiceManagerDashboard from '../dashboards/customer-service/CustomerServiceManagerDashboard'
import CustomerServiceOfficerDashboard from '../dashboards/customer-service/CustomerServiceOfficerDashboard'
import AccountantDashboard from '../dashboards/finance/AccountantDashboard'
import FinanceManagerDashboard from '../dashboards/finance/FinanceManagerDashboard'
import InventoryManagerDashboard from '../dashboards/inventory/InventoryManagerDashboard'
import StockOfficerDashboard from '../dashboards/inventory/StockOfficerDashboard'
import WarehouseManagerDashboard from '../dashboards/inventory/WarehouseManagerDashboard'
import DriverDashboard from '../dashboards/logistics/DriverDashboard'
import GeneralManagerDashboard from '../dashboards/management/GeneralManagerDashboard'
import OperationsManagerDashboard from '../dashboards/management/OperationsManagerDashboard'
import ProcurementOfficerDashboard from '../dashboards/procurement/ProcurementOfficerDashboard'
import SalesManagerDashboard from '../dashboards/sales/SalesManagerDashboard'
import SalesOfficerDashboard from '../dashboards/sales/SalesOfficerDashboard'
import { Panel } from '../dashboards/shared/ui'

type RoleDashboard = ComponentType<{ profile: StaffProfile }>

// Each staff role opens its own department dashboard. The Director uses the
// executive dashboard instead.
const ROLE_DASHBOARDS: Record<string, RoleDashboard> = {
  'General Manager': GeneralManagerDashboard,
  'Operations Manager': OperationsManagerDashboard,
  'Finance Manager': FinanceManagerDashboard,
  Accountant: AccountantDashboard,
  'Procurement Officer': ProcurementOfficerDashboard,
  'Inventory Manager': InventoryManagerDashboard,
  'Warehouse Manager': WarehouseManagerDashboard,
  'Stock Officer': StockOfficerDashboard,
  'Branch Manager': BranchManagerDashboard,
  'Sales Manager': SalesManagerDashboard,
  'Sales Officer': SalesOfficerDashboard,
  'Customer Service Manager': CustomerServiceManagerDashboard,
  'Customer Service Officer': CustomerServiceOfficerDashboard,
  'Driver / Rider': DriverDashboard,
}

function UnassignedWorkspace({ profile }: { profile: StaffProfile }) {
  const details: [string, string][] = [
    ['Staff name', profile.full_name],
    ['Email address', profile.email],
    ['Department', profile.department],
    ['Employee number', profile.employee_number],
  ]

  return (
    <Panel
      title="No dashboard for this role yet"
      description={`Your staff profile is verified, but the ${profile.primary_role || 'current'} role has no dashboard. Ask an administrator to check your role.`}
    >
      <dl className="grid gap-3 sm:grid-cols-2">
        {details.map(([label, value]) => (
          <div key={label} className="rounded-xl bg-slate-50 p-4">
            <dt className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
              {label}
            </dt>
            <dd className="mt-2 break-all text-sm font-semibold text-slate-800">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  )
}

export default function Dashboard() {
  const profile = useOutletContext<StaffProfile>()

  if (profile.primary_role === 'Owner / Director') {
    return <ExecutiveDashboard profile={profile} />
  }

  const RoleView = ROLE_DASHBOARDS[profile.primary_role]

  if (RoleView) {
    return <RoleView profile={profile} />
  }

  return <UnassignedWorkspace profile={profile} />
}
