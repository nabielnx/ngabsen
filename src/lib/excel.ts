import type { RekapEkspor } from "@/lib/rekap-ekspor";
import { formatBulan, namaHari, tanggalKeDateUTC, TZ } from "@/lib/waktu";

/** Membuat file .xlsx di browser (exceljs dimuat dinamis agar tidak membebani bundle). */
export async function buatExcelRekap(data: RekapEkspor): Promise<Blob> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = "Absensi Toko";
  wb.created = new Date();
  const judul = `Rekap Absensi ${data.namaToko}, ${formatBulan(data.bulan)}`;

  // ---------- Ringkasan ----------
  const ws = wb.addWorksheet("Ringkasan", { views: [{ state: "frozen", ySplit: 3 }] });
  ws.addRow([judul]).font = { bold: true, size: 14 };
  ws.addRow([`Dibuat ${new Date(data.dibuat).toLocaleString("id-ID", { timeZone: TZ })} WIB`]).font = { italic: true, size: 9 };
  const header = ws.addRow([
    "No", "Nama", "Username", "No. HP", "Hari kerja", "Hadir", "Tepat waktu", "Telat (hari)",
    "Total telat (menit)", "Telat kembali (menit)", "Alpa", "Libur toko", "Libur (disetujui)", "Tidak absen pulang", "Pulang cepat", "Total jam kerja",
  ]);
  header.font = { bold: true };
  header.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
    c.border = { bottom: { style: "thin" } };
    c.alignment = { wrapText: true, vertical: "middle" };
  });
  data.karyawan.forEach((k, i) => {
    const r = k.ringkasan;
    ws.addRow([
      i + 1, k.nama, k.username, k.noHp ?? "", r.hariKerja, r.hadir, r.tepatWaktu, r.telat,
      r.totalTelatMenit, r.totalTelatKembaliMenit, r.alpa, r.liburToko, r.libur, r.tidakAbsenPulang, r.pulangCepat,
      Math.round((r.totalMenitKerja / 60) * 100) / 100,
    ]);
  });
  ws.columns = [
    { width: 5 }, { width: 24 }, { width: 14 }, { width: 15 }, { width: 10 }, { width: 8 }, { width: 11 },
    { width: 11 }, { width: 12 }, { width: 13 }, { width: 8 }, { width: 10 }, { width: 11 }, { width: 12 }, { width: 11 }, { width: 13 },
  ];
  ws.getColumn(16).numFmt = "0.00";

  // ---------- Detail harian ----------
  const wd = wb.addWorksheet("Detail harian", { views: [{ state: "frozen", ySplit: 1 }] });
  const h2 = wd.addRow([
    "Nama", "Tanggal", "Hari", "Status", "Jadwal masuk", "Jam masuk", "Jam pulang", "Telat (menit)", "Jam kerja", "Aktivitas", "Keterangan",
  ]);
  h2.font = { bold: true };
  h2.eachCell((c) => {
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5E7EB" } };
  });
  const WARNA: Partial<Record<string, string>> = {
    telat: "FFFEF3C7",
    alpa: "FFFEE2E2",
    libur: "FFE0F2FE",
    libur_toko: "FFE0F2FE",
  };
  for (const k of data.karyawan) {
    for (const h of k.hari) {
      const row = wd.addRow([
        k.nama,
        tanggalKeDateUTC(h.tanggal),
        namaHari(h.tanggal),
        h.statusLabel,
        h.jadwalMasuk,
        h.jamMasuk,
        h.jamPulang,
        h.telatMenit || "",
        h.menitKerja != null ? Math.round((h.menitKerja / 60) * 100) / 100 : "",
        h.aktivitas,
        h.keterangan,
      ]);
      const warna = WARNA[h.status];
      if (warna) row.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: warna } };
    }
  }
  wd.columns = [
    { width: 24 }, { width: 12 }, { width: 9 }, { width: 16 }, { width: 12 }, { width: 10 }, { width: 10 },
    { width: 12 }, { width: 10 }, { width: 42 }, { width: 35 },
  ];
  wd.getColumn(2).numFmt = "dd/mm/yyyy";
  wd.getColumn(9).numFmt = "0.00";
  wd.autoFilter = { from: "A1", to: "K1" };

  const buf = await wb.xlsx.writeBuffer();
  return new Blob([buf], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}
