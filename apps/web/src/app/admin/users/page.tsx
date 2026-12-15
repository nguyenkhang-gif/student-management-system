import { dehydrate, HydrationBoundary } from "@tanstack/react-query";
import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell";
import { getQueryClient } from "@/lib/query-client";
import { callApiAsUser, requireUser } from "@/lib/session";
import { parseUserFilters, toUserQuery, USERS_KEY, type UserList } from "@/lib/users";
import { UsersView } from "./users-view";

export const metadata: Metadata = { title: "Tài khoản" };

export default async function AdminUsersPage({ searchParams }: PageProps<"/admin/users">) {
  const user = await requireUser("/admin/users");

  const params = await searchParams;
  const filters = parseUserFilters({ get: (name) => [params[name]].flat()[0] ?? null });
  const queryClient = getQueryClient();
  // When this fails nothing is cached, and the browser loads the list itself.
  await queryClient.prefetchQuery({
    queryKey: [USERS_KEY, filters],
    queryFn: async () => {
      const result = await callApiAsUser<UserList>(`/users?${toUserQuery(filters)}`);
      if (!result.ok) throw new Error("User list could not be loaded");
      return result.data;
    },
  });

  return (
    <AppShell user={user} path="/admin/users">
      <HydrationBoundary state={dehydrate(queryClient)}>
        <UsersView currentUserId={user.sub} />
      </HydrationBoundary>
    </AppShell>
  );
}
