
import { Link, Navigate, Route, Routes } from 'react-router-dom'

import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import StaffManagement from './pages/StaffManagement'
import BranchNetworkPage from './pages/BranchNetworkPage'
import ProductCataloguePage from './pages/ProductCataloguePage'
import ProductInventoryDetailsPage from './pages/ProductInventoryDetailsPage'
import UnitTrackingPage from './pages/UnitTrackingPage'
import SettingsPage from './pages/SettingsPage'
import ModulePage from './pages/ModulePage'

import DashboardLayout from './layout/DashboardLayout'
import ProtectedRoute from './auth/ProtectedRoute'

function InventoryPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">
          Inventory Management
        </h1>

        <p className="mt-2 text-sm text-gray-600">
          Monitor inventory across warehouses and branches, and manage
          stock information for products in the Bofik Ecosystem.
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Product Inventory
        </h2>

        <p className="mt-2 text-sm text-gray-600">
          Select a product from the product catalogue to view its
          inventory balances across accessible locations.
        </p>

        <Link
          to="/dashboard/products"
          className="mt-5 inline-flex items-center rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          Open Product Catalogue
        </Link>
      </div>
    </div>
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

          {/* Staff management */}
          <Route
            path="/dashboard/staff"
            element={<StaffManagement />}
          />

          {/* Branch network */}
          <Route
            path="/dashboard/branches"
            element={<BranchNetworkPage />}
          />

          {/* Inventory management landing page */}
          <Route
            path="/dashboard/inventory"
            element={<InventoryPage />}
          />

          {/* Product inventory details */}
          <Route
            path="/dashboard/inventory/products/:productId"
            element={<ProductInventoryDetailsPage />}
          />

          {/* Product catalogue */}
          <Route
            path="/dashboard/products"
            element={<ProductCataloguePage />}
          />

          {/* Unit tracking: stock in cartons and bags */}
          <Route
            path="/dashboard/units"
            element={<UnitTrackingPage />}
          />

          {/* Settings and profile */}
          <Route
            path="/dashboard/settings"
            element={<SettingsPage />}
          />

          {/* Modules that are not built yet */}
          <Route
            path="/dashboard/modules/:moduleKey"
            element={<ModulePage />}
          />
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