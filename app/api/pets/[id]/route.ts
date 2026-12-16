import { NextResponse, type NextRequest } from "next/server";
import {
  deletePet,
  isEditablePetValues,
  PetNotFoundError,
  updatePet,
} from "@/lib/pets-store";

export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function allowedOrigin(request: NextRequest): string | null {
  const origin = request.headers.get("origin");
  if (!origin) return null;

  const sameOrigin = new URL(request.url).origin;
  const adminOrigin =
    process.env.HOPET_ADMIN_ORIGIN ?? "http://localhost:3001";
  return origin === sameOrigin || origin === adminOrigin ? origin : null;
}

function responseHeaders(request: NextRequest): HeadersInit {
  const origin = allowedOrigin(request);
  return {
    Vary: "Origin",
    ...(origin
      ? {
          "Access-Control-Allow-Origin": origin,
          "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
        }
      : {}),
  };
}

function isAllowedRequest(request: NextRequest): boolean {
  const origin = request.headers.get("origin");
  return !origin || allowedOrigin(request) === origin;
}

function errorResponse(
  error: unknown,
  request: NextRequest,
  status = 500,
) {
  const message =
    error instanceof Error ? error.message : "Не удалось обработать карточку.";
  if (status === 500) console.error("Pets API error:", error);
  return NextResponse.json({ error: message }, { status, headers: responseHeaders(request) });
}

export async function PATCH(request: NextRequest, context: RouteContext) {
  if (!isAllowedRequest(request)) {
    return errorResponse(new Error("Источник запроса не разрешён."), request, 403);
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse(new Error("Тело запроса должно быть JSON."), request, 400);
  }

  if (!isEditablePetValues(body)) {
    return errorResponse(new Error("Проверьте заполнение карточки."), request, 400);
  }

  try {
    const { id } = await context.params;
    return NextResponse.json(await updatePet(id, body), {
      headers: responseHeaders(request),
    });
  } catch (error) {
    return errorResponse(
      error,
      request,
      error instanceof PetNotFoundError ? 404 : 500,
    );
  }
}

export async function DELETE(request: NextRequest, context: RouteContext) {
  if (!isAllowedRequest(request)) {
    return errorResponse(new Error("Источник запроса не разрешён."), request, 403);
  }

  try {
    const { id } = await context.params;
    return NextResponse.json(await deletePet(id), {
      headers: responseHeaders(request),
    });
  } catch (error) {
    return errorResponse(
      error,
      request,
      error instanceof PetNotFoundError ? 404 : 500,
    );
  }
}

export async function OPTIONS(request: NextRequest) {
  if (!isAllowedRequest(request)) {
    return errorResponse(new Error("Источник запроса не разрешён."), request, 403);
  }
  return new Response(null, { status: 204, headers: responseHeaders(request) });
}
