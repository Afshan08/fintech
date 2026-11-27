import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { LoginPage } from "@/pages/LoginPage";
import { RegisterPage } from "@/pages/RegisterPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { CustomerDashboard } from "@/pages/CustomerDashboard";
import { TransferPage } from "@/pages/TransferPage";
import { VaultsPage } from "@/pages/VaultsPage";
import { AnalystDashboard } from "@/pages/AnalystDashboard";
import { ThreatOpsPage } from "@/pages/ThreatOpsPage";
import { LiveFeedPage } from "@/pages/LiveFeedPage";
import { AdminDashboard } from "@/pages/AdminDashboard";
import { CustomerAnalyticsPage } from "@/pages/CustomerAnalyticsPage";
import { TicketsPage } from "@/pages/TicketsPage";

const RootRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (user.role === "customer") return <Navigate to="/customer" replace />;
  if (user.role === "analyst") return <Navigate to="/analyst" replace />;
  if (user.role === "admin") return <Navigate to="/admin" replace />;
  return <Navigate to="/login" replace />;
};

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Authenticated Routes */}
          <Route element={<ProtectedRoute />}>
            <Route path="/" element={<RootRedirect />} />
          </Route>

          {/* Customer Portal */}
          <Route element={<ProtectedRoute allowedRoles={["customer"]} />}>
            <Route path="/customer" element={<CustomerDashboard />} />
            <Route path="/customer/transfer" element={<TransferPage />} />
            <Route path="/customer/vaults" element={<VaultsPage />} />
          </Route>

          {/* Analyst Console (Analyst only) */}
          <Route element={<ProtectedRoute allowedRoles={["analyst"]} />}>
            <Route path="/analyst" element={<AnalystDashboard />} />
            <Route path="/analyst/simulator" element={<ThreatOpsPage />} />
            <Route path="/analyst/live-feed" element={<LiveFeedPage />} />
          </Route>

          {/* Support & Complaint Tickets (Customer & Analyst) */}
          <Route element={<ProtectedRoute allowedRoles={["customer", "analyst"]} />}>
            <Route path="/tickets" element={<TicketsPage />} />
          </Route>

          {/* Admin Center (Admin only) */}
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="/admin/customers" element={<CustomerAnalyticsPage />} />
          </Route>

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
