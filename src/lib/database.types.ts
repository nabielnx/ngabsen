
export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[]

export type Database = {
  
  "graphql_public": {
          Tables: {
            [_ in never]: never
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "graphql":
{ Args: { "extensions"?: Json,"operationName"?: string,"query"?: string,"variables"?: Json }; Returns: Json
                           }
          }
          Enums: {
            [_ in never]: never
          }
          CompositeTypes: {
            [_ in never]: never
          }
        },"public": {
          Tables: {
            "activity_types": {
                  Row: {
                    "aktif": boolean,"batas_menit": number,"created_at": string,"id": number,"jam_anjuran": string | null,"nama": string,"updated_at": string,"urutan": number
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"batas_menit"?: number,"created_at"?: string,"id"?: never,"jam_anjuran"?: string | null,"nama": string,"updated_at"?: string,"urutan"?: number
                  }
                  Update: {
                    "aktif"?: boolean,"batas_menit"?: number,"created_at"?: string,"id"?: never,"jam_anjuran"?: string | null,"nama"?: string,"updated_at"?: string,"urutan"?: number
                  }
                  Relationships: []
                },"attendance": {
                  Row: {
                    "catatan_admin": string | null,"created_at": string,"diubah_at": string | null,"diubah_oleh": string | null,"foto_dihapus_at": string | null,"foto_masuk": string | null,"foto_pulang": string | null,"id": number,"jadwal_masuk": string,"jadwal_pulang": string,"jam_masuk": string | null,"jam_pulang": string | null,"shift_id": number | null,"status": Database["public"]['Enums']["status_absen"] | null,"tanggal": string,"telat_menit": number,"toleransi_menit": number,"user_id": string,"via_tablet_masuk": boolean,"via_tablet_pulang": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "catatan_admin"?: string | null,"created_at"?: string,"diubah_at"?: string | null,"diubah_oleh"?: string | null,"foto_dihapus_at"?: string | null,"foto_masuk"?: string | null,"foto_pulang"?: string | null,"id"?: never,"jadwal_masuk": string,"jadwal_pulang": string,"jam_masuk"?: string | null,"jam_pulang"?: string | null,"shift_id"?: number | null,"status"?: Database["public"]['Enums']["status_absen"] | null,"tanggal": string,"telat_menit"?: number,"toleransi_menit": number,"user_id": string,"via_tablet_masuk"?: boolean,"via_tablet_pulang"?: boolean
                  }
                  Update: {
                    "catatan_admin"?: string | null,"created_at"?: string,"diubah_at"?: string | null,"diubah_oleh"?: string | null,"foto_dihapus_at"?: string | null,"foto_masuk"?: string | null,"foto_pulang"?: string | null,"id"?: never,"jadwal_masuk"?: string,"jadwal_pulang"?: string,"jam_masuk"?: string | null,"jam_pulang"?: string | null,"shift_id"?: number | null,"status"?: Database["public"]['Enums']["status_absen"] | null,"tanggal"?: string,"telat_menit"?: number,"toleransi_menit"?: number,"user_id"?: string,"via_tablet_masuk"?: boolean,"via_tablet_pulang"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_diubah_oleh_fkey"
      columns: ["diubah_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_shift_id_fkey"
      columns: ["shift_id"]
isOneToOne: false
      referencedRelation: "shifts"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"attendance_activities": {
                  Row: {
                    "activity_type_id": number | null,"attendance_id": number,"batas_menit": number,"created_at": string,"durasi_menit": number | null,"foto_dihapus_at": string | null,"foto_mulai": string | null,"foto_selesai": string | null,"id": number,"jam_mulai": string,"jam_selesai": string | null,"nama_aktivitas": string,"tanggal": string,"telat_kembali_menit": number,"user_id": string,"via_tablet_mulai": boolean,"via_tablet_selesai": boolean
                  }
                  ComputedFields: never
                  Insert: {
                    "activity_type_id"?: number | null,"attendance_id": number,"batas_menit": number,"created_at"?: string,"durasi_menit"?: number | null,"foto_dihapus_at"?: string | null,"foto_mulai"?: string | null,"foto_selesai"?: string | null,"id"?: never,"jam_mulai": string,"jam_selesai"?: string | null,"nama_aktivitas": string,"tanggal": string,"telat_kembali_menit"?: number,"user_id": string,"via_tablet_mulai"?: boolean,"via_tablet_selesai"?: boolean
                  }
                  Update: {
                    "activity_type_id"?: number | null,"attendance_id"?: number,"batas_menit"?: number,"created_at"?: string,"durasi_menit"?: number | null,"foto_dihapus_at"?: string | null,"foto_mulai"?: string | null,"foto_selesai"?: string | null,"id"?: never,"jam_mulai"?: string,"jam_selesai"?: string | null,"nama_aktivitas"?: string,"tanggal"?: string,"telat_kembali_menit"?: number,"user_id"?: string,"via_tablet_mulai"?: boolean,"via_tablet_selesai"?: boolean
                  }
                  Relationships: [
                    {
      foreignKeyName: "attendance_activities_activity_type_id_fkey"
      columns: ["activity_type_id"]
isOneToOne: false
      referencedRelation: "activity_types"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_activities_attendance_id_fkey"
      columns: ["attendance_id"]
isOneToOne: false
      referencedRelation: "attendance"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "attendance_activities_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"libur_toko": {
                  Row: {
                    "created_at": string,"dibuat_oleh": string | null,"keterangan": string,"tanggal": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"dibuat_oleh"?: string | null,"keterangan"?: string,"tanggal": string
                  }
                  Update: {
                    "created_at"?: string,"dibuat_oleh"?: string | null,"keterangan"?: string,"tanggal"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "libur_toko_dibuat_oleh_fkey"
      columns: ["dibuat_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"mode_absen": {
                  Row: {
                    "created_at": string,"session_id": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "created_at"?: string,"session_id": string,"user_id": string
                  }
                  Update: {
                    "created_at"?: string,"session_id"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "mode_absen_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pengajuan_libur": {
                  Row: {
                    "alasan": string,"catatan_admin": string | null,"created_at": string,"diputuskan_at": string | null,"diputuskan_oleh": string | null,"id": number,"status": Database["public"]['Enums']["status_pengajuan"],"tanggal_mulai": string,"tanggal_selesai": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "alasan": string,"catatan_admin"?: string | null,"created_at"?: string,"diputuskan_at"?: string | null,"diputuskan_oleh"?: string | null,"id"?: never,"status"?: Database["public"]['Enums']["status_pengajuan"],"tanggal_mulai": string,"tanggal_selesai": string,"user_id": string
                  }
                  Update: {
                    "alasan"?: string,"catatan_admin"?: string | null,"created_at"?: string,"diputuskan_at"?: string | null,"diputuskan_oleh"?: string | null,"id"?: never,"status"?: Database["public"]['Enums']["status_pengajuan"],"tanggal_mulai"?: string,"tanggal_selesai"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pengajuan_libur_diputuskan_oleh_fkey"
      columns: ["diputuskan_oleh"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    },{
      foreignKeyName: "pengajuan_libur_user_id_fkey"
      columns: ["user_id"]
isOneToOne: false
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"pin_admin": {
                  Row: {
                    "gagal": number,"kunci_sampai": string | null,"pin_hash": string,"updated_at": string,"user_id": string
                  }
                  ComputedFields: never
                  Insert: {
                    "gagal"?: number,"kunci_sampai"?: string | null,"pin_hash": string,"updated_at"?: string,"user_id": string
                  }
                  Update: {
                    "gagal"?: number,"kunci_sampai"?: string | null,"pin_hash"?: string,"updated_at"?: string,"user_id"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "pin_admin_user_id_fkey"
      columns: ["user_id"]
isOneToOne: true
      referencedRelation: "profiles"
      referencedColumns: ["id"]
    }
                  ]
                },"profiles": {
                  Row: {
                    "aktif": boolean,"created_at": string,"foto_profil": string | null,"id": string,"nama": string,"no_hp": string | null,"nonaktif_sejak": string | null,"role": Database["public"]['Enums']["peran"],"shift_id": number | null,"tanggal_mulai": string,"updated_at": string,"username": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"created_at"?: string,"foto_profil"?: string | null,"id": string,"nama": string,"no_hp"?: string | null,"nonaktif_sejak"?: string | null,"role"?: Database["public"]['Enums']["peran"],"shift_id"?: number | null,"tanggal_mulai"?: string,"updated_at"?: string,"username": string
                  }
                  Update: {
                    "aktif"?: boolean,"created_at"?: string,"foto_profil"?: string | null,"id"?: string,"nama"?: string,"no_hp"?: string | null,"nonaktif_sejak"?: string | null,"role"?: Database["public"]['Enums']["peran"],"shift_id"?: number | null,"tanggal_mulai"?: string,"updated_at"?: string,"username"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "profiles_shift_id_fkey"
      columns: ["shift_id"]
isOneToOne: false
      referencedRelation: "shifts"
      referencedColumns: ["id"]
    }
                  ]
                },"shifts": {
                  Row: {
                    "aktif": boolean,"created_at": string,"id": number,"jam_masuk": string,"jam_pulang": string,"nama": string,"toleransi_menit": number,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "aktif"?: boolean,"created_at"?: string,"id"?: never,"jam_masuk": string,"jam_pulang": string,"nama": string,"toleransi_menit"?: number,"updated_at"?: string
                  }
                  Update: {
                    "aktif"?: boolean,"created_at"?: string,"id"?: never,"jam_masuk"?: string,"jam_pulang"?: string,"nama"?: string,"toleransi_menit"?: number,"updated_at"?: string
                  }
                  Relationships: [
                    
                  ]
                },"store_settings": {
                  Row: {
                    "default_shift_id": number,"foto_toko": string | null,"id": boolean,"nama_toko": string,"updated_at": string
                  }
                  ComputedFields: never
                  Insert: {
                    "default_shift_id": number,"foto_toko"?: string | null,"id"?: boolean,"nama_toko"?: string,"updated_at"?: string
                  }
                  Update: {
                    "default_shift_id"?: number,"foto_toko"?: string | null,"id"?: boolean,"nama_toko"?: string,"updated_at"?: string
                  }
                  Relationships: [
                    {
      foreignKeyName: "store_settings_default_shift_id_fkey"
      columns: ["default_shift_id"]
isOneToOne: false
      referencedRelation: "shifts"
      referencedColumns: ["id"]
    }
                  ]
                }
          }
          Views: {
            [_ in never]: never
          }
          Functions: {
            "atur_pin_admin":
{ Args: { "p_pin": string,"p_user_id": string }; Returns: undefined
                           },
"catat_aktivitas": {
  Args: { "p_aksi": string,"p_activity_type_id"?: number | null,"p_dry_run"?: boolean,"p_foto"?: string,"p_user_id": string }; Returns: {
    "activity_type_id": number | null,
    "attendance_id": number,
    "batas_menit": number,
    "created_at": string,
    "durasi_menit": number | null,
    "foto_dihapus_at": string | null,
    "foto_mulai": string | null,
    "foto_selesai": string | null,
    "id": number,
    "jam_mulai": string,
    "jam_selesai": string | null,
    "nama_aktivitas": string,
    "tanggal": string,
    "telat_kembali_menit": number,
    "user_id": string,
    "via_tablet_mulai": boolean,
    "via_tablet_selesai": boolean
  }
  SetofOptions: {
    from: "*"
    to: "attendance_activities"
    isOneToOne: true
    isSetofReturn: false
  }
},
"catat_absen":
{ Args: { "p_dry_run"?: boolean,"p_foto": string,"p_jenis": string,"p_user_id": string }; Returns: {
              "catatan_admin": string | null,
"created_at": string,
"diubah_at": string | null,
"diubah_oleh": string | null,
"foto_dihapus_at": string | null,
"foto_masuk": string | null,
"foto_pulang": string | null,
"id": number,
"jadwal_masuk": string,
"jadwal_pulang": string,
"jam_masuk": string | null,
"jam_pulang": string | null,
"shift_id": number | null,
"status": Database["public"]['Enums']["status_absen"] | null,
"tanggal": string,
"telat_menit": number,
"toleransi_menit": number,
"user_id": string,
"via_tablet_masuk": boolean,
"via_tablet_pulang": boolean
            }
                          SetofOptions: {
        from: "*"
        to: "attendance"
        isOneToOne: true
        isSetofReturn: false
      } },
"cek_pin_admin":
{ Args: { "p_pin": string,"p_user_id": string }; Returns: string
                           },
"hari_ini_jakarta":
{ Args: Record<PropertyKey, never>; Returns: string
                           },
"hitung_status_masuk":
{ Args: { "p_jadwal": string,"p_jam": string,"p_tanggal": string,"p_toleransi": number }; Returns: Record<string, unknown>
                           },
"koreksi_absen":
{ Args: { "p_catatan": string,"p_jam_masuk": string,"p_jam_pulang"?: string,"p_tanggal": string,"p_user_id": string }; Returns: {
              "catatan_admin": string | null,
"created_at": string,
"diubah_at": string | null,
"diubah_oleh": string | null,
"foto_dihapus_at": string | null,
"foto_masuk": string | null,
"foto_pulang": string | null,
"id": number,
"jadwal_masuk": string,
"jadwal_pulang": string,
"jam_masuk": string | null,
"jam_pulang": string | null,
"shift_id": number | null,
"status": Database["public"]['Enums']["status_absen"] | null,
"tanggal": string,
"telat_menit": number,
"toleransi_menit": number,
"user_id": string,
"via_tablet_masuk": boolean,
"via_tablet_pulang": boolean
            }
                          SetofOptions: {
        from: "*"
        to: "attendance"
        isOneToOne: true
        isSetofReturn: false
      } }
          }
          Enums: {
            "peran": "admin"|"karyawan","status_absen": "tepat_waktu"|"telat","status_pengajuan": "menunggu"|"disetujui"|"ditolak"
          }
          CompositeTypes: {
            [_ in never]: never
          }
        }
}

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
  ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
      Row: infer R
    }
    ? R
    : never
  : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Insert: infer I
    }
    ? I
    : never
  : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
  ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
      Update: infer U
    }
    ? U
    : never
  : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
  ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
  : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
  ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
  : never

export const Constants = {
  "graphql_public": {
          Enums: {
            
          }
        },"public": {
          Enums: {
            "peran": ["admin", "karyawan"],"status_absen": ["tepat_waktu", "telat"],"status_pengajuan": ["menunggu", "disetujui", "ditolak"]
          }
        }
} as const
