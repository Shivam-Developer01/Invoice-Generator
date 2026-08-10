import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import DashboardLayout from "../components/layout/DashboardLayout/DashboardLayout";
import Loader from "../components/ui/Loader/Loader";

import ProtectedRoute from "./ProtectedRoute";
import PublicRoute from "./PublicRoute";
import RoleRoute from "./RoleRoute";
import routes from "../config/routes";

// Lazy-loaded Page Components for Code-Splitting
const LoginPage = lazy(() => import("../features/auth/pages/LoginPage"));
const DashboardPage = lazy(() => import("../features/dashboard/pages/DashboardPage"));
const CustomersPage = lazy(() => import("../features/customers/pages/CustomersPage"));
const DocumentsPage = lazy(() => import("../features/documents/pages/DocumentsPage"));
const CreateDocumentPage = lazy(() => import("../features/documents/pages/CreateDocumentPage"));
const DocumentSettingsPage = lazy(() => import("../features/documentSettings/pages/DocumentSettingsPage"));
const UsersPage = lazy(() => import("../features/users/pages/UsersPage"));
const AuditLogsPage = lazy(() => import("../features/auditLogs/pages/AuditLogsPage"));
const ProfilePage = lazy(() => import("../features/profile/pages/ProfilePage"));
const ChangePasswordPage = lazy(() => import("../features/profile/pages/ChangePasswordPage"));
const CompaniesPage = lazy(() => import("../features/company/pages/CompaniesPage"));

function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        {/* Default */}
        <Route path="/" element={<Navigate to={routes.LOGIN} replace />} />

        {/* Public */}
        <Route element={<PublicRoute />}>
          <Route path={routes.LOGIN} element={<LoginPage />} />
        </Route>

        {/* Protected */}
        <Route element={<ProtectedRoute />}>
          <Route element={<DashboardLayout />}>
            <Route path={routes.DASHBOARD} element={<DashboardPage />} />

            <Route
              path={routes.CREATE_DOCUMENT}
              element={<CreateDocumentPage />}
            />

            <Route path={routes.EDIT_DOCUMENT} element={<CreateDocumentPage />} />

            <Route path={routes.DOCUMENTS} element={<DocumentsPage />} />

            <Route path={routes.CUSTOMERS} element={<CustomersPage />} />

            <Route path={routes.COMPANIES} element={<CompaniesPage />} />

            <Route
              path={routes.DOCUMENT_SETTINGS}
              element={<DocumentSettingsPage />}
            />

            <Route path={routes.AUDIT_LOGS} element={<AuditLogsPage />} />

            <Route path={routes.PROFILE} element={<ProfilePage />} />

            <Route
              path={routes.CHANGE_PASSWORD}
              element={<ChangePasswordPage />}
            />
          </Route>

          {/* Co-Founder Only */}
          <Route element={<RoleRoute allowedRoles={["CO_FOUNDER"]} />}>
            <Route element={<DashboardLayout />}>
              <Route path={routes.USERS} element={<UsersPage />} />
            </Route>
          </Route>
        </Route>

        {/* 404 */}
        <Route path="*" element={<Navigate to={routes.LOGIN} replace />} />
      </Routes>
    </Suspense>
  );
}

export default AppRoutes;
