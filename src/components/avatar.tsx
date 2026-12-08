import { cn } from "@/lib/utils";

const UKURAN = {
  sm: { box: "size-10 text-xs", px: 40 },
  md: { box: "size-12 text-sm", px: 48 },
  lg: { box: "size-16 text-lg", px: 64 },
} as const;

function inisial(nama: string): string {
  const kata = nama.trim().split(/\s+/).filter(Boolean);
  if (kata.length === 0) return "?";
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase();
  return `${kata[0][0]}${kata[kata.length - 1][0]}`.toUpperCase();
}

/** Foto profil bulat (fallback inisial nama bila belum ada foto). */
export function Avatar({
  nama,
  foto,
  size = "sm",
  className,
}: {
  nama: string;
  foto?: string | null;
  size?: keyof typeof UKURAN;
  className?: string;
}) {
  const { box, px } = UKURAN[size];
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full border-[1.5px] border-border bg-secondary font-bold text-foreground select-none",
        box,
        className,
      )}
    >
      {foto ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/foto-profil?path=${encodeURIComponent(foto)}`}
          alt={nama}
          width={px}
          height={px}
          loading="lazy"
          className="size-full object-cover"
        />
      ) : (
        <span aria-hidden="true">{inisial(nama)}</span>
      )}
    </span>
  );
}
