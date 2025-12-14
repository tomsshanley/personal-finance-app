import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function Home() {
  return (
    <main className="flex h-full flex-col items-center justify-center bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-400 to-blue-800">
      <div className="space-y-6 text-center">
        <h1 className={cn("text-6xl font-semibold text-white drop-shadow-md")}>
          Finance App
        </h1>
        <p className="text-white text-lg">
          A simple finance and budgeting tracking app
        </p>
        <div>
          <Button variant="secondary" size="lg" asChild>
            <Link href="/auth/login">
              Sign in
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
