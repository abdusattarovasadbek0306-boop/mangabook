import { getAllGenres } from "@/lib/queries";
import { AdminClient } from "@/components/AdminClient";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  const genres = getAllGenres();
  return <AdminClient genres={genres} />;
}
