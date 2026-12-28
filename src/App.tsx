import { Navigate, Outlet, Route, Routes } from 'react-router-dom'

import Login from './pages/Login'
import AcceptInvite from './pages/AcceptInvite'
import StaffSignUp from './pages/StaffSignUp'
import DirectorAccess from './pages/DirectorAccess'
import Dashboard from './pages/Dashboard'
import StaffManagement from './pages/StaffManagement'
import BranchNetworkPage from './pages/BranchNetworkPage'
import ProductCataloguePage from './pages/ProductCataloguePage'
import ProductInventoryDetailsPage from './pages/ProductInventoryDetailsPage'
import InventoryOverviewPage from './pages/InventoryOverviewPage'
import NotificationsPage from './pages/NotificationsPage'
import BrandsPage from './pages/BrandsPage'
import OperationsPage from './pages/OperationsPage'
import AssignmentsPage from './pages/AssignmentsPage'
import UnitCodesPage from './pages/UnitCodesPage'
import SalesOrdersPage from './pages/SalesOrdersPage'
import PaymentsPage from './pages/PaymentsPage'
import StockIntakePage from './pages/StockIntakePage'
import SiteWorkspacePage from './pages/SiteWorkspacePage'
import UnitCodeRecordPage from './pages/UnitCodeRecordPage'
import { ProcurementFrame } from './procurement/ProcurementFrame'
import OrdersPage from './procurement/OrdersPage'
import OrderDetailPage from './procurement/OrderDetailPage'
import NewOrderPage from './procurement/NewOrderPage'
import InvoicesPage from './procurement/InvoicesPage'
import PurchasesPricingPage from './procurement/PurchasesPricingPage'
import SuppliersPage from './procurement/SuppliersPage'
import ProductsPage from './procurement/ProductsPage'
import ModulePage from './pages/ModulePage'
import OverviewPage from './pages/OverviewPage'
import SalesTerminalPage from './pages/SalesTerminalPage' // <-- Added Import
import AccessGate from './roles/AccessGate'

import DashboardLayout from './layout/DashboardLayout'
import ProtectedRoute from './auth/ProtectedRoute'

// Shared frame for every procurement page: one data load, one header and tab strip.
function ProcurementLayout() {
  return (
    <AccessGate>
      <ProcurementFrame>
        <Outlet />
      </ProcurementFrame>
    </AccessGate>
  )
}

export default function App() {
  return (
    <Routes>
      {/* Authentication routes */}
      <Route
        path="/executive/login"
        element={<Login portal="executive" />}
      />

      <Route
        path="/staff/login"
        element={<Login portal="staff" />}
      />

      {/* Public: a staff member creates an account with a one-time code */}
      <Route
        path="/staff/sign-up"
        element={<StaffSignUp />}
      />

      {/* Public: a new Director activates their account */}
      <Route
        path="/executive/accept-invite"
        element={<AcceptInvite />}
      />

      <Route
        path="/login"
        element={<Navigate to="/staff/login" replace />}
      />

      {/* Protected dashboard routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<DashboardLayout />}>
          {/* Main dashboard */}
          <Route
            path="/dashboard"
            element={<Dashboard />}
          />

          {/* Director access (invitations) */}
          <Route
            path="/dashboard/directors"
            element={<AccessGate><DirectorAccess /></AccessGate>}
          />

          {/* Staff management */}
          <Route
            path="/dashboard/staff"
            element={<AccessGate><StaffManagement /></AccessGate>}
          />

          {/* Branch network */}
          <Route
            path="/dashboard/branches"
            element={<AccessGate><BranchNetworkPage /></AccessGate>}
          />

          {/* Each role's own overview */}
          <Route
            path="/dashboard/overview"
            element={<OverviewPage />}
          />

          {/* Operations management */}
          <Route
            path="/dashboard/operations"
            element={<OperationsPage />}
          />

          {/* Unit codes: shipments per product per location */}
          <Route
            path="/dashboard/unit-codes"
            element={<AccessGate><UnitCodesPage /></AccessGate>}
          />

          {/* Site workspaces: where branch and warehouse staff land after login */}
          <Route path="/workspace/branch" element={<SiteWorkspacePage kind="BRANCH" />} />
          <Route path="/workspace/warehouse" element={<SiteWorkspacePage kind="WAREHOUSE" />} />

          {/* Stock intake: counting in, adjustments, opening stock */}
          <Route path="/dashboard/stock-intake" element={<AccessGate><StockIntakePage /></AccessGate>} />

          {/* Procurement: orders, invoices, purchases and prices, suppliers */}
          <Route element={<ProcurementLayout />}>
            <Route path="/dashboard/purchase-orders" element={<OrdersPage />} />
            <Route path="/dashboard/purchase-orders/new" element={<NewOrderPage />} />
            <Route path="/dashboard/purchase-orders/invoices" element={<InvoicesPage />} />
            <Route path="/dashboard/purchase-orders/:id" element={<OrderDetailPage />} />
            <Route path="/dashboard/procurement" element={<PurchasesPricingPage />} />
            <Route path="/dashboard/procurement/products" element={<ProductsPage />} />
            <Route path="/dashboard/procurement/suppliers" element={<SuppliersPage />} />
          </Route>

          {/* Bank payments, unmatched queue and reconciliation */}
          <Route path="/dashboard/payments" element={<AccessGate><PaymentsPage /></AccessGate>} />
          <Route path="/dashboard/reconciliation" element={<AccessGate><PaymentsPage /></AccessGate>} />

          {/* Full record for one unit code */}
          <Route path="/dashboard/unit-codes/:id" element={<UnitCodeRecordPage />} />

          {/* Sales orders against unit codes */}
          <Route
            path="/dashboard/sales-orders"
            element={<AccessGate><SalesOrdersPage /></AccessGate>}
          />

          {/* Sales Terminal (POS) */}
          <Route
            path="/dashboard/sales-terminal"
            element={<AccessGate><SalesTerminalPage /></AccessGate>}
          />

          {/* Staff-to-location assignments (Operations) */}
          <Route
            path="/dashboard/assignments"
            element={<AccessGate><AssignmentsPage /></AccessGate>}
          />

          {/* Inventory overview and per-product locations */}
          <Route
            path="/dashboard/inventory"
            element={<AccessGate><InventoryOverviewPage /></AccessGate>}
          />
          <Route
            path="/dashboard/inventory/products/:productId"
            element={<AccessGate><ProductInventoryDetailsPage /></AccessGate>}
          />

          {/* Product catalogue and goods and brands */}
          <Route
            path="/dashboard/products"
            element={<AccessGate><ProductCataloguePage /></AccessGate>}
          />
          <Route
            path="/dashboard/brands"
            element={<AccessGate><BrandsPage /></AccessGate>}
          />

          {/* Notifications (every role) */}
          <Route
            path="/dashboard/notifications"
            element={<NotificationsPage />}
          />

          {/* Every other sidenav page */}
          <Route path="/dashboard/:module" element={<ModulePage />} />
        </Route>
      </Route>

      {/* Default route */}
      <Route
        path="/"
        element={<Navigate to="/staff/login" replace />}
      />

      {/* Unknown routes */}
      <Route
        path="*"
        element={<Navigate to="/staff/login" replace />}
      />
    </Routes>
  )
}