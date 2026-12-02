import "./globals.css";
import { ThemeProvider } from "@/lib/theme-context";
import { AuthProvider } from "@/components/providers/auth-provider";
import { SiteBackground } from "@/components/ui/site-background";
import { ParticleBackground } from "@/components/ui/particle-background";

export const metadata = {
  title: "iValue Virtual Labs CoE | Center of Excellence - Multistack Solutions",
  description:
    "Empowering digital transformation with unified multistack solutions, pre-validated blueprints, and hands-on lab environments across Cloud, Security, IAM, and Compliance.",
  icons: {
    icon: "/assets/img/design-kit/favicon-iv-mark.png",
    shortcut: "/assets/img/design-kit/favicon-iv-mark.png",
    apple: "/assets/img/design-kit/favicon-iv-mark.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Geist+Mono:wght@400;500;600;700&display=swap"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&icon_names=search"
        />
      </head>
      <body className="min-h-screen flex flex-col bg-background text-foreground font-sans antialiased selection:bg-indigo-600/20 selection:text-indigo-950 dark:selection:bg-sky-400/25 dark:selection:text-white relative">
        <ThemeProvider>
          <AuthProvider>
            <SiteBackground />
            <ParticleBackground />
            <div className="relative z-10 flex min-h-screen flex-col bg-transparent">
              {children}
            </div>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
