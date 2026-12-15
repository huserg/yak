"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";

const THEME_COOKIE = "pos_theme";
const FONT_COOKIE = "pos_fontscale";
const FONT_STEPS = 4;

export async function toggleTheme(): Promise<void> {
  const cookieStore = await cookies();
  const current = cookieStore.get(THEME_COOKIE)?.value;
  cookieStore.set(THEME_COOKIE, current === "dark" ? "light" : "dark", {
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}

export async function adjustFontScale(delta: 1 | -1): Promise<void> {
  const cookieStore = await cookies();
  const current = Number(cookieStore.get(FONT_COOKIE)?.value ?? 1);
  const next = Math.min(FONT_STEPS - 1, Math.max(0, current + delta));
  cookieStore.set(FONT_COOKIE, String(next), {
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
    sameSite: "lax",
  });
  revalidatePath("/", "layout");
}
