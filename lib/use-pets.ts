"use client";

import { useEffect, useState } from "react";
import { pets as initialPets, type Pet } from "@/data/pets";

function isPetList(value: unknown): value is Pet[] {
  return (
    Array.isArray(value) &&
    value.every(
      (pet) =>
        pet &&
        typeof pet === "object" &&
        (typeof pet.id === "number" || typeof pet.id === "string") &&
        typeof pet.name === "string" &&
        (pet.type === "cat" || pet.type === "dog") &&
        typeof pet.shelterId === "string" &&
        typeof pet.media?.src === "string",
    )
  );
}

export function usePets() {
  const [pets, setPets] = useState<Pet[]>(initialPets);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadPets() {
      try {
        const response = await fetch("/api/pets", { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`Сервер ответил с кодом ${response.status}.`);
        }

        const result: unknown = await response.json();
        if (!isPetList(result)) {
          throw new Error("Сервер вернул карточки в неверном формате.");
        }

        if (active) {
          setPets(result);
          setError(null);
          setIsLoading(false);
        }
      } catch (loadError) {
        if (active) {
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Не удалось загрузить актуальные карточки.",
          );
          setIsLoading(false);
        }
      }
    }

    void loadPets();
    return () => {
      active = false;
    };
  }, []);

  return { pets, error, isLoading };
}
