import { AppHeader } from "@/components/app-header"
import { MobileNav } from "@/components/mobile-nav"
import { SearchResults } from "@/components/search-results"

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams

  return (
    <div className="min-h-screen pb-20">
      <AppHeader />

      <main className="px-4 py-6">
        <SearchResults query={q || ""} />
      </main>

      <MobileNav />
    </div>
  )
}
