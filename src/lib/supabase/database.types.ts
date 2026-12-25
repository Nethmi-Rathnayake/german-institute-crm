import type { Announcement, AnnouncementList, MyAnnouncement } from "@/lib/announcements/types";
import type { AnnouncementStatus, PaymentStatus, StudentStatus, UserRole } from "@/lib/domain";
import type { MyDocument } from "@/lib/documents/types";
import type { MyPayment, PaymentDetail, PaymentList } from "@/lib/payments/types";
import type {
  AdminOverview,
  Level,
  MyProfile,
  StudentList,
  StudentRecord,
} from "@/lib/students/types";

/** What the functions that change something return. `problem` is a message key. */
export type Saved = { saved: true } | { problem: string };
export type Created = { id: string } | { problem: string };

type NoArgs = Record<string, never>;

/**
 * Mirrors supabase/migrations. Only what the API allows is listed: roles and
 * profiles can only be read, and everything else is reached through the functions.
 */
export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string;
          email: string;
          phone: string | null;
          terms_accepted_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
      user_roles: {
        Row: { id: string; user_id: string; role: UserRole; created_at: string };
        Insert: Record<string, never>;
        Update: Record<string, never>;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      get_my_student_status: { Args: NoArgs; Returns: StudentStatus | null };
      list_levels: { Args: NoArgs; Returns: Level[] };
      get_admin_overview: { Args: NoArgs; Returns: AdminOverview };
      list_students: {
        Args: {
          search?: string | null;
          with_status?: StudentStatus | null;
          with_level?: string | null;
          sort_by?: string;
          descending?: boolean;
          page_number?: number;
          page_size?: number;
        };
        Returns: StudentList;
      };
      get_student: { Args: { student_id: string }; Returns: StudentRecord | null };
      save_student: {
        Args: { student_id: string; details: Record<string, string> };
        Returns: boolean;
      };
      set_student_status: {
        Args: { student_id: string; new_status: StudentStatus };
        Returns: boolean;
      };
      save_student_progress: {
        Args: { student_id: string; level_id: string; progress: number; note?: string | null };
        Returns: Saved;
      };
      list_payments: {
        Args: {
          search?: string | null;
          with_status?: PaymentStatus | null;
          of_student?: string | null;
          page_number?: number;
          page_size?: number;
        };
        Returns: PaymentList;
      };
      get_payment: { Args: { payment_id: string }; Returns: PaymentDetail | null };
      review_payment: {
        Args: { payment_id: string; new_status: PaymentStatus; reason?: string | null };
        Returns: Saved;
      };
      get_my_profile: { Args: NoArgs; Returns: MyProfile };
      save_my_profile: { Args: { details: Record<string, string> }; Returns: Saved };
      set_my_photo: { Args: { photo_path: string }; Returns: Saved };
      get_my_documents: { Args: NoArgs; Returns: MyDocument[] };
      add_my_document: {
        Args: { category: string; file_path: string; file_name: string; title?: string | null };
        Returns: Created;
      };
      replace_my_document: {
        Args: { document_id: string; file_path: string; file_name: string };
        Returns: Saved;
      };
      get_my_payments: { Args: NoArgs; Returns: MyPayment[] };
      submit_payment: {
        Args: {
          amount: number;
          slip_path: string;
          slip_name: string;
          slip_reference: string;
          note?: string | null;
          replaces?: string | null;
        };
        Returns: Created;
      };
      list_announcements: {
        Args: {
          search?: string | null;
          with_status?: AnnouncementStatus | null;
          page_number?: number;
          page_size?: number;
        };
        Returns: AnnouncementList;
      };
      get_announcement: { Args: { announcement_id: string }; Returns: Announcement | null };
      save_announcement: {
        Args: {
          title: string;
          content: string;
          announcement_date: string;
          new_status: AnnouncementStatus;
          announcement_id?: string | null;
        };
        Returns: Created;
      };
      set_announcement_status: {
        Args: { announcement_id: string; new_status: AnnouncementStatus };
        Returns: Saved;
      };
      delete_announcement: { Args: { announcement_id: string }; Returns: Saved };
      get_my_announcements: { Args: { max_count?: number | null }; Returns: MyAnnouncement[] };
      get_my_announcement: {
        Args: { announcement_id: string };
        Returns: MyAnnouncement | null;
      };
    };
    Enums: {
      user_role: UserRole;
      student_status: StudentStatus;
      catalog_status: "active" | "inactive";
      payment_status: PaymentStatus;
      announcement_status: AnnouncementStatus;
    };
    CompositeTypes: Record<string, never>;
  };
};
