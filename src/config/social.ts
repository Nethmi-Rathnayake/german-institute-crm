export type SocialNetwork = "facebook" | "youtube" | "linkedin" | "instagram";

/** Add `href` once an account exists. Without it the icon is not a link. */
export const socialAccounts: {
  network: SocialNetwork;
  name: string;
  href?: string;
}[] = [
  { network: "facebook", name: "Facebook" },
  { network: "youtube", name: "YouTube" },
  { network: "linkedin", name: "LinkedIn" },
  { network: "instagram", name: "Instagram" },
];
