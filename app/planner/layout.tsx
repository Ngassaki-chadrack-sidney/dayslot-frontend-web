import { Providers } from "@/lib/supabase/providers";

export default function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <div className="flex h-svh flex-col overflow-hidden">
        <div className="mx-auto flex h-full w-full flex-col">
          <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {children}
          </main>
        </div>
      </div>
    </Providers>
  );
}
