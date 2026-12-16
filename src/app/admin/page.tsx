import { getAllGenres } from "@/lib/queries";
import { AdminClient } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const genres = await getAllGenres();
  return <AdminClient genres={genres} />;
}
