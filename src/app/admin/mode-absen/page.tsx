import { Tablet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth";
import { adaPin } from "@/lib/mode-absen";
import { bukaModeAbsen } from "./actions";
import { FormPin } from "./form-pin";

export const metadata = { title: "Mode Absen · Admin" };

export default async function ModeAbsenPage() {
  const admin = await requireAdmin();
  const punyaPin = await adaPin(admin.id);

  return (
    <div className="mx-auto flex w-full max-w-xl flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-bold">Mode Absen</h1>
        <p className="text-muted-foreground">Tablet ini jadi layar absen karyawan. Kembali ke admin pakai PIN.</p>
      </div>

      {punyaPin ? (
        <>
          <form action={bukaModeAbsen}>
            <Button type="submit" size="lg" className="w-full"><Tablet /> Buka mode absen</Button>
          </form>
          <section className="flex flex-col gap-3 border-t-[1.5px] pt-6">
            <h2 className="font-bold">Ganti PIN</h2>
            <FormPin mulai={false} tombol="Simpan PIN baru" />
          </section>
        </>
      ) : (
        <section className="flex flex-col gap-3">
          <h2 className="font-bold">Buat PIN dulu</h2>
          <FormPin mulai tombol="Simpan PIN & buka mode absen" />
        </section>
      )}
    </div>
  );
}
