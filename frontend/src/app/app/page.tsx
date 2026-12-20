"use client";

import { useAuth } from "@/lib/providers";
import { StudentDashboard } from "./student-dashboard";
import { TeacherAnalytics } from "./analytics/teacher-analytics";

export default function DashboardPage() {
  const { user } = useAuth();
  return user?.role === "student" ? <StudentDashboard /> : <TeacherAnalytics />;
}
