import { appIconResponse } from "@/lib/appIcon";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The icon iOS puts on the home screen. */
export default function AppleIcon() {
  return appIconResponse(size.width);
}
