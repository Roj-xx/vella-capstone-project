import { Suspense, lazy } from "react";
import { createBrowserRouter } from "react-router-dom";
import Home from "../pages/Home";
import Login from "../pages/Login";
import Dashboard from "../pages/Dashboard";
import ManageDonors from "../pages/ManageDonors";
import DonationDrives from "../pages/DonationDrives";
import ManageDrive from "../pages/ManageDrives";
import DriveRecordDetails from "../pages/DriveRecordDetails";
import RequestBlood from "../pages/RequestBlood";
import ManageRequest from "../pages/ManageBloodRequest";
import NotFound from "../pages/NotFound";
import RootLayout from "../layouts/RootLayout";
import AdminLayout from "../layouts/AdminLayout";
import RequestRecordDetails from "../pages/RequestRecordDetails";
import Notifications from "../pages/Notifications";
import SystemAdmin from "../pages/SystemAdmin";
import SystemAdminFeedback from "../pages/SystemAdminFeedback";
import SystemAdminActivity from "../pages/SystemAdminActivity";
import RewardsLeaderboard from "../pages/RewardsLeaderboard";
import EducationalContent from "../pages/EducationalContent";
import ReportsAnalytics from "../pages/ReportsAnalytics";
import Settings from "../pages/Settings";
const ReleaseNotes = lazy(() => import("../pages/ReleaseNotes"));
const LegalDocs = lazy(() => import("../pages/LegalDocs"));

import SystemUserRoute from "../components/SystemUserRoute";
import SystemAdminRoute from "../components/SystemAdminRoute";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <RootLayout />,
    children: [
      {
        path: "/",
        element: <Home />,
      },
    ],
  },
  {
    path: "/releases",
    element: (
      <Suspense fallback={null}>
        <ReleaseNotes />
      </Suspense>
    ),
  },
  {
    path: "/privacy-policy",
    element: (
      <Suspense fallback={null}>
        <LegalDocs />
      </Suspense>
    ),
  },
  {
    path: "/login",
    element: <Login />,
  },
  {
    path: "/system-user",
    element: <SystemUserRoute />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          {
            path: "dashboard",
            element: <Dashboard />,
          },
          {
            path: "donors",
            element: <ManageDonors />,
          },
          {
            path: "requests",
            element: <RequestBlood />,
          },
          {
            path: "requests/:requestId/manage",
            element: <ManageRequest />,
          },
          {
            path: "drives",
            element: <DonationDrives />,
          },
          {
            path: "drives/:driveId/manage",
            element: <ManageDrive />,
          },
          {
            path: "drives/records/:recordId",
            element: <DriveRecordDetails />,
          },
          {
            path: "requests/records/:recordId",
            element: <RequestRecordDetails />,
          },
          {
            path: "notifications",
            element: <Notifications />,
          },
          {
            path: "analytics",
            element: <ReportsAnalytics />,
          },
          {
            path: "rewards",
            element: <RewardsLeaderboard />,
          },
          {
            path: "education",
            element: <EducationalContent />,
          },
          {
            path: "settings",
            element: <Settings />,
          },
        ],
      },
    ],
  },
  {
    path: "/system-admin",
    element: <SystemAdminRoute />,
    children: [
      {
        index: true,
        element: <SystemAdmin />,
      },
      {
        path: "feedback",
        element: <SystemAdminFeedback />,
      },
      {
        path: "activity",
        element: <SystemAdminActivity />,
      },
    ],
  },
  {
    path: "*",
    element: <NotFound />,
  },
]);