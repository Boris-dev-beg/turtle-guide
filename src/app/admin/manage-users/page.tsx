
import SectionLayout from "../_components/shared/SectionLayout";
import UsersOverview from "./_components/UsersOverview";
import { getAdminUsersOverviewData } from "@/services/admin-users.service";
import { getAdminUsersPage } from "@/lib/admin-users";
import UsersDirectory from "./_components/UsersDirectory";

/** Affiche les indicateurs de comptes et les liens vers les sections de gestion dédiées. */
export default async function ManageUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    tab?: string;
    search?: string;
    emailVerified?: string;
    role?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  if (params.tab === "users") {
    const result = await getAdminUsersPage({
      search: params.search ?? "",
      emailVerified: params.emailVerified ?? "all",
      role: params.role ?? "all",
      page: params.page ?? "1",
    });

    return (
      <SectionLayout
        title="Tous les utilisateurs"
        subtitle="Recherchez et consultez les comptes inscrits sur TurtleGuide."
      >
        <UsersDirectory result={result} />
      </SectionLayout>
    );
  }

  const data = await getAdminUsersOverviewData();

  return (
    <SectionLayout
      title="Gestion des utilisateurs"
      subtitle="Consultez les comptes inscrits et gérez les accès administrateur."
    >
      <UsersOverview data={data} />
    </SectionLayout>
  );
}
