"use client";

import PetDetails from "@/components/PetDetails";
import { useParams } from "next/navigation";
import Link from "next/link";
import PetInfoBlock from "@/components/PetInfoBlock";
import { shelters } from "@/data/shelters";
import { usePets } from "@/lib/use-pets";

export default function PetPage() {
    const params = useParams();
    const { pets, error, isLoading } = usePets();
    const pet = pets.find((p) => String(p.id) === String(params.id));
    const shelter = pet ? shelters.find((item) => item.id === pet.shelterId) : undefined;
    if (isLoading && !pet) {
        return <p className="px-6 py-12 text-center">Загружаем карточку питомца...</p>;
    }

    if (!pet) {
        return (
            <div className="max-w-360 mx-auto px-6 py-12">
                {error && (
                    <p role="alert" className="mb-4 rounded-lg bg-[#ffecce] px-4 py-3 text-sm text-[#200f09]">
                        Не удалось загрузить актуальные карточки: {error}
                    </p>
                )}
                <div className="bg-white rounded-lg shadow-lg p-6 text-center">
                    <h1 className="text-2xl font-bold text-gray-900 mb-4">
                        Питомец не найден
                    </h1>
                    <Link href="/" className="bg-gray-800 text-white px-6 py-3 rounded-lg" >
                        Вернуться на главную
                    </Link>
                </div>
            </div>
        );
    }
    return (
        <div className="max-w-360 mx-auto">
            <PetInfoBlock pet={pet} shelter={shelter} />
            <PetDetails pet={pet} />
        </div>
    )
}