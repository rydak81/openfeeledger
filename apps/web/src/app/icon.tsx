import BrandGlyph from "@/components/BrandGlyph";
import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(<BrandGlyph size={32} />, size);
}
