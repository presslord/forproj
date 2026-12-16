import { Pet } from "@/data/pets";
import Image from "next/image";
import Link from "next/link";
import { Shelter } from "@/data/shelters";
import ApplicationModal from "@/components/ApplicationModal";
import { useState } from "react";

interface PetInfoBlockProps {
    pet : Pet;
    shelter?: Shelter;
}

export default function PetInfoBlock({ pet, shelter }: PetInfoBlockProps) {
    const [isApplicationOpen, setIsApplicationOpen] = useState(false);
    const age = pet.age.trim();
    const ageLabel = /^\d+(?:[.,]\d+)?$/.test(age) ? `${age} год(а)` : age;

    return (
        <>
    <div className="bg-white rounded-lg shadow-lg md-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
            <div className="aspect-square w-full overflow-hidden rounded-lg bg-gray-200">
                {pet.media.type === "video" ? (
                <video className="h-full w-full object-center object-cover" autoPlay muted loop playsInline>
                    <source src={pet.media.src} type ="video/mp4" />
                    </video>
                ) : (
                    <img 
                    src={pet.media.src}
                    alt={pet.media.alt}
                    className="h-full w-full object-center object-cover"></img>
                )}

            </div>

            <div className="flex flex-col justify-start p-4 md:p-6">
                <h1 className="text-2xl md:text-3xl text-gray-900 font-bold mb-1 md:mb-2">{pet.name}</h1>
                <p className="text-sm md:text-base text-gray-600 md-3 md:mb-4">
                    {pet.type === "cat" ? "Кошка" : "Собака"}
                    {ageLabel ? `, ${ageLabel}` : ""}
                </p>
                <div className="text-sm md:text-base text-gray-700">
                    <p>{pet.description}</p>
                </div>
                {shelter && (
                <div className="mt-5 rounded-3xl bg-gray-50 p-4 md:mt-auto md:pt-6 md:p-5">
                    <div className="flex items-center gap-4">
                        <div className="relative h-16 w-16 overflow-hidden rounded-[100%] min-w-16 min-h-16 bg-gray-100 shadow-2xl">
                            <Image src={shelter.avatarImage} alt={"Shelter avatar"} fill sizes="64px" className="object-cover" />
                        </div>
                        <div>
                            <p className="text-sm font-medium text-gray-500">Приют</p>
                            <h2 className="text-xl font-bold text-gray-900">{shelter.name}</h2>
                            <p className="mt-1 text-sm text-gray-60">{shelter.city} | {shelter.workingHours}</p>
                        </div>
                    </div>
                    <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                            <Link
                            href={`/shelters/${shelter.id}`}
                            className="inline-flex items-center justify-center text-sm font-medium rounded-full px-5 py-2.5 border border-[#d86542]/20 bg-[#d86542]/10 text-[#d86542] hover:bg-[#d86542] hover:text-white">
                                Перейти в приют
                            </Link>
                            <button 
                            type="button"
                            onClick={() => setIsApplicationOpen(true)}
                            className="cursor-pointer inline-flex items-center justify-center rounded-full border border-[#200f09] bg-[#200f09] text-white px-5 py-3 text-sm font-medium  transition hover:bg-[#200f09]/85 ">
                                Забрать питомца
                            </button>
                            
                        </div>
                </div>
            )}
            </div>
        </div>
    </div>
    <ApplicationModal isOpen={isApplicationOpen} petName={pet.name} shelterName={shelter?.name} onClose={() => setIsApplicationOpen(false)}/>
    </>
   );
}