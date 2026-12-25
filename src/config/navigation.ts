import {
  CircleCheck,
  CircleX,
  Clock,
  Eye,
  FolderOpen,
  History,
  List,
  Pencil,
  Upload,
  UserCheck,
  UserX,
  CreditCard,
  GraduationCap,
  House,
  Info,
  FilePen,
  Megaphone,
  Send,
  Mail,
  TrendingUp,
  User,
  Users,
  type LucideIcon,
} from "lucide-react";
import type messages from "../../messages/en.json";

type NavigationMessages = (typeof messages)["Navigation"];

/** Key of a page label within the "Navigation" messages, e.g. "admin.students". */
export type PageKey = {
  [Area in keyof NavigationMessages]: `${Area}.${keyof NavigationMessages[Area] & string}`;
}[keyof NavigationMessages];

export type PageLink = {
  href: string;
  labelKey: PageKey;
};

export type NavigationItem = PageLink & {
  icon: LucideIcon;
  /**
   * Pages within the section, which opens like a dropdown. The first one is usually
   * the section's own address; a query ("?status=pending") picks a view of it.
   */
  children?: NavigationItem[];
};

export const publicNavigation: NavigationItem[] = [
  { href: "/", labelKey: "public.home", icon: House },
  { href: "/levels", labelKey: "public.levels", icon: GraduationCap },
  { href: "/about", labelKey: "public.about", icon: Info },
  { href: "/contact", labelKey: "public.contact", icon: Mail },
];

export const adminNavigation: NavigationItem[] = [
  { href: "/admin/dashboard", labelKey: "admin.dashboard", icon: House },
  {
    href: "/admin/students",
    labelKey: "admin.students",
    icon: Users,
    children: [
      { href: "/admin/students", labelKey: "admin.studentsAll", icon: List },
      { href: "/admin/students?status=active", labelKey: "admin.studentsActive", icon: UserCheck },
      { href: "/admin/students?status=inactive", labelKey: "admin.studentsInactive", icon: UserX },
    ],
  },
  {
    href: "/admin/payments",
    labelKey: "admin.payments",
    icon: CreditCard,
    children: [
      { href: "/admin/payments", labelKey: "admin.paymentsAll", icon: List },
      { href: "/admin/payments?status=pending", labelKey: "admin.paymentsPending", icon: Clock },
      { href: "/admin/payments?status=confirmed", labelKey: "admin.paymentsConfirmed", icon: CircleCheck },
      { href: "/admin/payments?status=rejected", labelKey: "admin.paymentsRejected", icon: CircleX },
    ],
  },
  { href: "/admin/progress", labelKey: "admin.progress", icon: TrendingUp },
  {
    href: "/admin/announcements",
    labelKey: "admin.announcements",
    icon: Megaphone,
    children: [
      { href: "/admin/announcements", labelKey: "admin.announcementsAll", icon: List },
      { href: "/admin/announcements?status=published", labelKey: "admin.announcementsPublished", icon: Send },
      { href: "/admin/announcements?status=draft", labelKey: "admin.announcementsDrafts", icon: FilePen },
    ],
  },
];

export const studentNavigation: NavigationItem[] = [
  { href: "/student/dashboard", labelKey: "student.dashboard", icon: House },
  {
    href: "/student/profile",
    labelKey: "student.profile",
    icon: User,
    children: [
      { href: "/student/profile", labelKey: "student.profileView", icon: Eye },
      { href: "/student/profile/edit", labelKey: "student.profileEdit", icon: Pencil },
    ],
  },
  { href: "/student/progress", labelKey: "student.progress", icon: TrendingUp },
  { href: "/student/documents", labelKey: "student.documents", icon: FolderOpen },
  {
    href: "/student/payments",
    labelKey: "student.payments",
    icon: CreditCard,
    children: [
      { href: "/student/payments", labelKey: "student.paymentsHistory", icon: History },
      { href: "/student/payments/new", labelKey: "student.paymentsUpload", icon: Upload },
    ],
  },
  { href: "/student/announcements", labelKey: "student.announcements", icon: Megaphone },
];

export const footerQuickLinks: PageLink[] = [
  { href: "/", labelKey: "public.home" },
  { href: "/levels", labelKey: "public.levels" },
  { href: "/about", labelKey: "public.about" },
];

export const footerSupportLinks: PageLink[] = [
  { href: "/faq", labelKey: "support.faq" },
  { href: "/contact", labelKey: "support.contact" },
  { href: "/help", labelKey: "support.help" },
  { href: "/privacy", labelKey: "support.privacy" },
];

export const footerLegalLinks: PageLink[] = [
  { href: "/terms", labelKey: "support.terms" },
  { href: "/privacy", labelKey: "support.privacy" },
];

/** Pages the header search can find. */
export const searchablePages: PageLink[] = [
  ...publicNavigation,
  { href: "/faq", labelKey: "support.faq" },
  { href: "/help", labelKey: "support.help" },
  { href: "/privacy", labelKey: "support.privacy" },
  { href: "/terms", labelKey: "support.terms" },
];
