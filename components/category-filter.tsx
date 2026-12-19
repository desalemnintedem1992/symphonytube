"use client"

import { Button } from "@/components/ui/button"
import { CATEGORIES } from "@/lib/video-types"

interface CategoryFilterProps {
  value: string
  onChange: (value: string) => void
}

export function CategoryFilter({ value, onChange }: CategoryFilterProps) {
  const items = [{ id: "all", label: "Toutes" }, ...CATEGORIES]
  return (
    <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 scrollbar-hide">
      {items.map((category) => (
        <Button
          key={category.id}
          variant={value === category.id ? "default" : "outline"}
          size="sm"
          className="flex-shrink-0 rounded-full"
          onClick={() => onChange(category.id)}
        >
          {category.label}
        </Button>
      ))}
    </div>
  )
}
