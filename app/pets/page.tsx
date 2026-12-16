"use client";

import { useState } from "react";
import FilterButtons, { type Category } from "@/components/FilterButtons";
import PetGrid from "@/components/PetGrid";
import { usePets } from "@/lib/use-pets";

export default function PetsPage() {
  const { pets, error } = usePets();
  const [category, setCategory] = useState<Category>("Все");
  const filteredPets = pets.filter((pet) => {
      if (category === "Кошки") return pet.type === "cat";
      if (category === "Собаки") return pet.type === "dog";
      return true;
    });

  return (
    <div className="space-y-4">
      {error && (
        <p role="alert" className="rounded-lg bg-[#ffecce] px-4 py-3 text-sm text-[#200f09]">
          Не удалось загрузить новые карточки: {error}
        </p>
      )}
      <FilterButtons onFilterChange={setCategory} />
      <PetGrid pets={filteredPets} />
    </div>
  );
}