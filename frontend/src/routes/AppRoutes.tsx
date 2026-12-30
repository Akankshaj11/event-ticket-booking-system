import { Routes, Route } from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";

import ProtectedRoute from "./ProtectedRoute";
import AdminRoute from "./AdminRoute";
import GuestRoute from "./GuestRoute";

import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import MyBookingsPage from "../pages/MyBookingsPage";
import SavedEventsPage from "../pages/SavedEventsPage";
import UnauthorizedPage from "../pages/UnauthorizedPage";
import NotFoundPage from "../pages/NotFoundPage";

import DashboardPage from "../pages/admin/DashboardPage";
import ManageEventsPage from "../pages/admin/ManageEventsPage";
import CreateEventPage from "../pages/admin/CreateEventPage";
import EditEventPage from "../pages/admin/EditEventPage";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Customer layout */}
      <Route element={<MainLayout />}>
        <Route index element={<HomePage />} />

        <Route element={<ProtectedRoute />}>
          <Route path="my-bookings" element={<MyBookingsPage />} />
          <Route path="saved-events" element={<SavedEventsPage />} />
        </Route>
      </Route>

      {/* Authentication layout (guests only) */}
      <Route element={<GuestRoute />}>
        <Route element={<AuthLayout />}>
          <Route path="login" element={<LoginPage />} />
          <Route path="register" element={<RegisterPage />} />
        </Route>
      </Route>

      {/* Admin layout routes */}
      <Route element={<AdminRoute />}>
        <Route path="admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="events" element={<ManageEventsPage />} />
          <Route path="events/new" element={<CreateEventPage />} />
          <Route path="events/:id/edit" element={<EditEventPage />} />
        </Route>
      </Route>

      {/* Unauthorized & Unknown routes */}
      <Route path="unauthorized" element={<UnauthorizedPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
