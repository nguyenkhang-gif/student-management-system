import { requireUser } from "@/lib/session";

// Nothing to show here: requireUser always redirects to the login or home page.
export default async function Home() {
  await requireUser("/");
  return null;
}
