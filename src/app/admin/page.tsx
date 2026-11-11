import { redirect } from "next/navigation";
import { getCurrentStaff } from "@/server/auth/get-staff";

export default async function AdminIndexPage() {
  const staff = await getCurrentStaff();
  if (staff) {
    redirect("/admin/dashboard");
  }
  redirect("/admin/login");
}
