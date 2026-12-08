import { BookingWizard } from "./wizard";

export const dynamic = "force-dynamic";

export default function AgendarPage() {
  return (
    <main className="mx-auto min-h-screen max-w-lg px-4 py-8">
      <BookingWizard />
    </main>
  );
}
