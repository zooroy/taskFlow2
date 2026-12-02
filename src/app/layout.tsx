import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "taskFlow",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="zh-Hant">
      <body>{children}</body>
    </html>
  );
}
