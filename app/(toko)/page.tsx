import { Latar } from "@/components/dunia/latar";
import { Sambutan } from "@/components/kasir/sambutan";

export default function HalamanDepan() {
  return (
    <>
      <Latar stasiun="pintu" />
      <Sambutan />
    </>
  );
}
