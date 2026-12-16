import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";
import { pets as initialPets, type Pet } from "@/data/pets";

export interface NewPetValues {
  id: string;
  name: string;
  type: Pet["type"];
  age: string;
  description: string;
  health: string;
  photo: string;
  vaccinated: boolean;
  sterilized: boolean;
}

export class PetConflictError extends Error {}

export class PetNotFoundError extends Error {}

export function isNewPetValues(value: unknown): value is NewPetValues {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;

  return (
    typeof record.id === "string" &&
    record.id.length > 0 &&
    record.id.length <= 100 &&
    typeof record.name === "string" &&
    record.name.trim().length > 0 &&
    record.name.length <= 40 &&
    (record.type === "cat" || record.type === "dog") &&
    typeof record.age === "string" &&
    record.age.length <= 30 &&
    typeof record.description === "string" &&
    record.description.trim().length > 0 &&
    record.description.length <= 700 &&
    typeof record.health === "string" &&
    record.health.length <= 250 &&
    typeof record.photo === "string" &&
    record.photo.length <= 3_000_000 &&
    (record.photo.startsWith("/pets/") ||
      /^data:image\/(jpeg|png|webp);base64,/.test(record.photo)) &&
    typeof record.vaccinated === "boolean" &&
    typeof record.sterilized === "boolean"
  );
}

export function isEditablePetValues(
  value: unknown,
): value is Omit<NewPetValues, "id"> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return isNewPetValues({ ...(value as Record<string, unknown>), id: "update" });
}

const configuredFile = process.env.HOPET_PETS_FILE ?? "data/submitted-pets.json";
const petsFile = isAbsolute(configuredFile)
  ? configuredFile
  : resolve(process.cwd(), configuredFile);

let writeQueue: Promise<void> = Promise.resolve();

function isPet(value: unknown): value is Pet {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  const media = record.media;

  return (
    (typeof record.id === "number" || typeof record.id === "string") &&
    typeof record.shelterId === "string" &&
    typeof record.name === "string" &&
    (record.type === "cat" || record.type === "dog") &&
    !!media &&
    typeof media === "object" &&
    ((media as Record<string, unknown>).type === "image" ||
      (media as Record<string, unknown>).type === "video") &&
    typeof (media as Record<string, unknown>).src === "string" &&
    typeof (media as Record<string, unknown>).alt === "string" &&
    typeof record.description === "string" &&
    typeof record.age === "string" &&
    typeof record.vaccinated === "boolean" &&
    typeof record.litterTrained === "boolean" &&
    typeof record.health === "string" &&
    typeof record.sterilized === "boolean"
  );
}

async function readSubmittedPets(): Promise<Pet[]> {
  let contents: string;
  try {
    contents = await readFile(petsFile, "utf8");
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "ENOENT"
    ) {
      return [];
    }
    throw error;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(contents);
  } catch {
    throw new Error("Сохранённые карточки сайта имеют неверный JSON-формат.");
  }

  if (!Array.isArray(parsed) || !parsed.every(isPet)) {
    throw new Error("Сохранённые карточки сайта имеют неверную структуру.");
  }

  return parsed;
}

async function writeSubmittedPets(pets: Pet[]): Promise<void> {
  await mkdir(dirname(petsFile), { recursive: true });
  const temporaryFile = `${petsFile}.tmp`;
  await writeFile(temporaryFile, JSON.stringify(pets, null, 2), "utf8");
  await rename(temporaryFile, petsFile);
}

function withWriteLock<T>(operation: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(operation, operation);
  writeQueue = result.then(
    () => undefined,
    () => undefined,
  );
  return result;
}

export async function getPets(): Promise<Pet[]> {
  const submittedPets = await readSubmittedPets();
  return [...submittedPets, ...initialPets];
}

export function createPet(values: NewPetValues): Promise<Pet> {
  return withWriteLock(async () => {
    const submittedPets = await readSubmittedPets();
    if (
      submittedPets.some((pet) => String(pet.id) === values.id) ||
      initialPets.some((pet) => String(pet.id) === values.id)
    ) {
      throw new PetConflictError("Карточка с таким идентификатором уже существует.");
    }

    const pet: Pet = {
      id: values.id,
      shelterId: "lyubov",
      name: values.name.trim(),
      type: values.type,
      media: {
        type: "image",
        src: values.photo,
        alt: `Питомец ${values.name.trim()}`,
      },
      description: values.description.trim(),
      age: values.age.trim(),
      vaccinated: values.vaccinated,
      litterTrained: false,
      health: values.health.trim(),
      sterilized: values.sterilized,
    };

    await writeSubmittedPets([pet, ...submittedPets]);
    return pet;
  });
}

export function updatePet(
  id: string,
  values: Omit<NewPetValues, "id">,
): Promise<Pet> {
  return withWriteLock(async () => {
    const submittedPets = await readSubmittedPets();
    const index = submittedPets.findIndex((pet) => String(pet.id) === id);
    if (index === -1) {
      throw new PetNotFoundError("Карточка не найдена в опубликованных данных.");
    }

    const currentPet = submittedPets[index];
    const updatedPet: Pet = {
      ...currentPet,
      name: values.name.trim(),
      type: values.type,
      media: {
        type: "image",
        src: values.photo,
        alt: `Питомец ${values.name.trim()}`,
      },
      description: values.description.trim(),
      age: values.age.trim(),
      vaccinated: values.vaccinated,
      health: values.health.trim(),
      sterilized: values.sterilized,
    };

    const updatedPets = [...submittedPets];
    updatedPets[index] = updatedPet;
    await writeSubmittedPets(updatedPets);
    return updatedPet;
  });
}

export function deletePet(id: string): Promise<Pet> {
  return withWriteLock(async () => {
    const submittedPets = await readSubmittedPets();
    const pet = submittedPets.find((item) => String(item.id) === id);
    if (!pet) {
      throw new PetNotFoundError("Карточка не найдена в опубликованных данных.");
    }

    await writeSubmittedPets(
      submittedPets.filter((item) => String(item.id) !== id),
    );
    return pet;
  });
}
