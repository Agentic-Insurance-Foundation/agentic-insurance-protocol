import Image from "next/image";

export function BrandMark({ size = 32 }: { size?: number }) {
  return <Image className="block flex-none" src="/design/aip-chestnut-transparent.png" width={size} height={size} alt="" />;
}
