import type { PaymentStatus } from "@/lib/domain";
import type { StudentListItem } from "@/lib/students/types";

/** As the database functions return it. Times are ISO strings. */
export type Payment = {
  id: string;
  amount: number;
  currency: string;
  /** The number printed on the bank slip. Null for payments made before it was asked. */
  referenceNumber: string | null;
  note: string | null;
  slipName: string;
  slipType: string | null;
  slipSize: number | null;
  status: PaymentStatus;
  rejectionReason: string | null;
  submittedAt: string;
  reviewedAt: string | null;
  /** Name of the admin who confirmed or rejected it. */
  reviewedBy: string | null;
  /** The rejected payment this one corrects. */
  replacesPaymentId: string | null;
  /** The payment that corrects this rejected one. */
  replacedBy: string | null;
};

export type PaymentListItem = Payment & {
  student: Pick<StudentListItem, "id" | "fullName" | "email" | "studentNumber">;
};

export type PaymentList = {
  items: PaymentListItem[];
  matches: number;
  page: number;
  /** All pending payments, regardless of the filters. */
  pending: number;
};

export type PaymentEvent = {
  status: PaymentStatus;
  rejectionReason: string | null;
  at: string;
  by: string | null;
};

export type PaymentDetail = Payment & {
  /** Object name in the private bucket. Only for signed links on the server. */
  slipPath: string;
  student: StudentListItem;
  history: PaymentEvent[];
};

/** A student's own payment. Admin names are left out. */
export type MyPayment = Omit<Payment, "reviewedBy"> & { slipPath: string };
