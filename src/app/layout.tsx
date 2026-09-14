import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import ErrorBoundary from '@/components/ErrorBoundary';
import "./globals.css";

/* Both typefaces are self-hosted. next/font downloads the Google Fonts CSS and
   font files at build time and serves them from this app's own origin, so a
   visitor's browser never talks to Google. The stylesheet @import this
   replaces did, on every page load, handing each visitor's IP, User-Agent and
   Referer to Google's font servers with no consent asked — the same leak the
   Umami middleware was removed for. To add a family, add it here; never a
   <link> or @import pointing at Google Fonts. src/self-hosted-fonts.test.ts
   fails if one comes back; it matches the hostnames anywhere, comments too.

   Only the build reaches Google, to fetch the files. `variable` exposes each
   family as a custom property on <html>; --font-body and --font-hud in
   globals.css are built on them. The weights are the ones the old @import
   asked for. */
const inter = Inter({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-inter",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-jetbrains-mono",
});

const SITE_URL = "https://osirisai.live";
const SITE_NAME = "OSIRIS";
const SITE_TITLE = "OSIRIS — Plateforme de renseignement en sources ouvertes | Suivi des vols, caméras et outils OSINT en direct";
const SITE_DESCRIPTION = "L’alternative open source à Palantir. Suivez plus de 10 000 avions, 2 000 satellites et des caméras du monde entier en temps réel sur un globe 3D. Lancez des analyses Nmap, des recherches DNS et WHOIS, l’analyse de certificats SSL et du renseignement sur les menaces — le tout depuis votre navigateur. Plus de 20 flux de données en direct : séismes, incendies, installations nucléaires, cybermenaces et conflits mondiaux. Gratuit et open source.";

export const viewport: Viewport = {
  themeColor: "#D4AF37",
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_TITLE,
    template: "%s | OSIRIS Renseignement",
  },
  description: SITE_DESCRIPTION,
  keywords: [
    // OSINT Tools - Primary focus
    "OSINT tools", "free OSINT tools", "online OSINT toolkit", "OSINT framework",
    "nmap online", "nmap scanner online", "free nmap scan", "port scanner online",
    "DNS lookup tool", "WHOIS lookup", "reverse DNS", "DNS records",
    "SSL certificate checker", "certificate transparency", "cert lookup",
    "BGP routing lookup", "ASN lookup", "IP geolocation",
    "threat intelligence", "threat intel lookup", "IP reputation check",
    "network reconnaissance", "recon tools", "penetration testing tools",
    "cybersecurity tools", "infosec tools", "security scanner",
    "linux OSINT tools", "kali linux tools online", "OSINT browser tools",
    
    // Intelligence Platform
    "OSINT", "open source intelligence", "intelligence platform", "global intelligence",
    "geospatial intelligence", "GEOINT", "SIGINT", "real-time tracking",
    "palantir alternative", "open source palantir", "intelligence dashboard",
    
    // Tracking & Data
    "flight tracker", "aircraft tracking", "ADS-B tracker", "live flight radar",
    "satellite tracking", "ISS tracker", "space station tracker",
    "CCTV cameras live", "security cameras worldwide", "live cameras",
    "earthquake monitor", "seismic activity", "USGS earthquake",
    "wildfire tracker", "NASA FIRMS", "active fires",
    "nuclear facilities map", "nuclear power plants",
    "severe weather alerts", "weather radar",
    "cyber threats dashboard", "CVE tracker",
    "space weather", "solar storm", "GPS jamming",
    "defense stocks", "commodities tracker",
    
    // Brand
    "osiris", "osirisai", "osirisai.live",
  ],
  authors: [{ name: "Osiris Project", url: SITE_URL }],
  creator: "Osiris Project",
  publisher: "Osiris Project",
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      { url: "/favicon-32x32.png", type: "image/png", sizes: "32x32" },
      { url: "/favicon-16x16.png", type: "image/png", sizes: "16x16" },
      { url: "/android-chrome-192x192.png", type: "image/png", sizes: "192x192" },
      { url: "/android-chrome-512x512.png", type: "image/png", sizes: "512x512" },
    ],
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180" },
    ],
    shortcut: "/favicon.ico",
    other: [
      {
        rel: "apple-touch-icon-precomposed",
        url: "/apple-touch-icon.png",
      },
    ],
  },
  manifest: "/site.webmanifest",
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: "OSIRIS — L’alternative open source à Palantir | Vols, caméras, satellites et outils OSINT en direct",
    description: "Suivez plus de 10 000 avions, 2 000 satellites et des caméras du monde entier sur un globe 3D. Lancez des analyses Nmap, DNS, WHOIS et de menaces depuis votre navigateur. Plus de 20 flux de renseignement en direct. Gratuit et open source.",
    type: "website",
    siteName: SITE_NAME,
    locale: "fr_FR",
    url: SITE_URL,
    images: [
      {
        url: `${SITE_URL}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "OSIRIS — Plateforme de renseignement en sources ouvertes, suivi en direct et outils OSINT",
        type: "image/png",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "🛰️ OSIRIS — L’alternative open source à Palantir | Suivi en direct et outils OSINT",
    description: "Suivez plus de 10 000 vols, des satellites et des caméras dans le monde entier. Lancez des analyses Nmap, DNS et WHOIS depuis votre navigateur. Plus de 20 flux de renseignement en direct. Gratuit et open source.",
    creator: "@simplifaisoul",
    site: "@simplifaisoul",
    images: [`${SITE_URL}/og-image.png`],
  },
  category: "technology",
  classification: "Renseignement et sécurité",
  other: {
    "apple-mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
    "apple-mobile-web-app-title": "OSIRIS",
    "mobile-web-app-capable": "yes",
    "msapplication-TileColor": "#06060C",
    "msapplication-config": "none",
  },
};

// JSON-LD Structured Data
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "OSIRIS — Boîte à outils OSINT et plateforme de renseignement",
  alternateName: ["OSIRIS", "OsirisAI", "Osiris OSINT"],
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "SecurityApplication",
  operatingSystem: "Web",
  browserRequirements: "Nécessite un navigateur récent",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "USD",
    availability: "https://schema.org/InStock",
  },
  featureList: [
    "Scan de ports Nmap depuis le navigateur, sans installation",
    "Consultation des enregistrements DNS (A, AAAA, MX, NS, TXT, CNAME)",
    "Recherche WHOIS sur l’enregistrement des domaines",
    "Recherche dans les journaux de transparence des certificats SSL/TLS",
    "Routage BGP et recherche d’ASN",
    "Géolocalisation IP et renseignement sur les menaces",
    "Suivi des vols en temps réel (plus de 10 000 avions via ADS-B)",
    "Suivi des satellites (plus de 2 000 objets, dont l’ISS)",
    "Caméras du monde entier (plus de 1 400 flux)",
    "Surveillance des séismes (flux USGS en direct)",
    "Détection des incendies (données satellite NASA FIRMS)",
    "Carte mondiale des installations nucléaires",
    "Alertes et suivi de la météo extrême",
    "Renseignement sur les cybermenaces et les CVE",
    "Météo spatiale et surveillance des tempêtes solaires",
    "Détection du brouillage GPS",
    "Suivi des marchés de la défense et des matières premières",
    "Fil d’actualités SIGINT agrégé",
    "Globe 3D interactif avec cycle jour / nuit",
    "Dossiers de renseignement par région",
  ],
  screenshot: `${SITE_URL}/og-image.png`,
  author: {
    "@type": "Organization",
    name: "Osiris Project",
    url: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" dir="ltr" className={`${inter.variable} ${jetbrainsMono.variable}`}>
      <head>
        <link rel="icon" href="/favicon.ico" sizes="any" />
        <link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />
        <link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="canonical" href={SITE_URL} />
        
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />

      </head>
      <body className="antialiased">
        <ErrorBoundary name="OSIRIS Core">
          {children}
        </ErrorBoundary>
      </body>
    </html>
  );
}
