import { notFound } from "next/navigation";
import { appIconResponse } from "@/lib/appIcon";

/** The installed app's icons, as the manifest lists them. */
const ICONS = {
  "192": { size: 192, maskable: false },
  "512": { size: 512, maskable: false },
  "maskable-512": { size: 512, maskable: true },
} as const;

export function generateStaticParams() {
  return Object.keys(ICONS).map((size) => ({ size }));
}

export async function GET(_request: Request, { params }: RouteContext<"/app-icon/[size]">) {
  const { size } = await params;
  const icon = ICONS[size as keyof typeof ICONS];
  if (!icon) notFound();
  return appIconResponse(icon.size, { maskable: icon.maskable });
}
