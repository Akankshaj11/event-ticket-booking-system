import {
  Routes,
  Route,
} from "react-router-dom";

import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import AdminLayout from "../layouts/AdminLayout";

import HomePage from "../pages/HomePage";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import MyBookingsPage from "../pages/MyBookingsPage";
import NotFoundPage from "../pages/NotFoundPage";

import DashboardPage from
  "../pages/admin/DashboardPage";

import ManageEventsPage from
  "../pages/admin/ManageEventsPage";

import CreateEventPage from
  "../pages/admin/CreateEventPage";

import EditEventPage from
  "../pages/admin/EditEventPage";

export default function AppRoutes() {

  return (
    <Routes>

      {/* Customer layout */}

      <Route element={<MainLayout />}>

        <Route
          index
          element={<HomePage />}
        />

        <Route
          path="my-bookings"
          element={<MyBookingsPage />}
        />

      </Route>

      {/* Authentication layout */}

      <Route element={<AuthLayout />}>

        <Route
          path="login"
          element={<LoginPage />}
        />

        <Route
          path="register"
          element={<RegisterPage />}
        />

      </Route>

      {/* Temporary admin layout routes */}

      <Route
        path="admin"
        element={<AdminLayout />}
      >

        <Route
          index
          element={<DashboardPage />}
        />

        <Route
          path="events"
          element={<ManageEventsPage />}
        />

        <Route
          path="events/new"
          element={<CreateEventPage />}
        />

        <Route
          path="events/:id/edit"
          element={<EditEventPage />}
        />

      </Route>

      {/* Unknown routes */}

      <Route
        path="*"
        element={<NotFoundPage />}
      />

    </Routes>
  );

}