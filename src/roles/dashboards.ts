import type { ComponentType } from 'react'

import type { StaffProfile } from '../api/profile'
import BranchManagerDashboard from '../dashboards/branch/BranchManagerDashboard'
import CustomerServiceManagerDashboard from '../dashboards/customer-service/CustomerServiceManagerDashboard'
import CustomerServiceOfficerDashboard from '../dashboards/customer-service/CustomerServiceOfficerDashboard'
import ExecutiveDashboard from '../dashboards/executive/ExecutiveDashboard'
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

export type DashboardComponent = ComponentType<{ profile: StaffProfile }>

export const DASHBOARDS: Record<string, DashboardComponent> = {
  'Owner / Director': ExecutiveDashboard,
  'General Manager': GeneralManagerDashboard,
  'Operations Manager': OperationsManagerDashboard,
  'Warehouse Manager': WarehouseManagerDashboard,
  'Inventory Manager': InventoryManagerDashboard,
  'Stock Officer': StockOfficerDashboard,
  'Finance Manager': FinanceManagerDashboard,
  Accountant: AccountantDashboard,
  'Branch Manager': BranchManagerDashboard,
  'Sales Manager': SalesManagerDashboard,
  'Sales Officer': SalesOfficerDashboard,
  'Customer Service Manager': CustomerServiceManagerDashboard,
  'Customer Service Officer': CustomerServiceOfficerDashboard,
  'Procurement Officer': ProcurementOfficerDashboard,
  'Driver / Rider': DriverDashboard,
}
