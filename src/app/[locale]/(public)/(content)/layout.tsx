export default function ContentLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6">{children}</div>
  );
}
