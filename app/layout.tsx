import type { Metadata, Viewport } from "next";
import { Caprasimo, Onest } from "next/font/google";
import "./globals.css";

const display = Caprasimo({ variable: "--font-display", subsets: ["latin", "latin-ext"], weight: "400" });
const body = Onest({ variable: "--font-body", subsets: ["latin", "latin-ext"] });
const title = "Knock on Europe: find investors by how they let you in";
const description = "223 European investors on one street. The door shows the way in: pitch form, letterbox, doorbell or introduction only. Practise your pitch, then go and knock.";
export const metadata: Metadata = {
  metadataBase: new URL("https://knock-on-europe.netlify.app"),
  title: { default: title, template: "%s | Knock on Europe" }, description, applicationName: "Knock on Europe",
  authors: [{ name: "micu-miracoli", url: "https://github.com/micu-miracoli" }, { name: "Claude, by Anthropic", url: "https://claude.com" }],
  openGraph: { type: "website", siteName: "Knock on Europe", locale: "en_GB", title, description, url: "/", images: [{ url: "/share.png", width: 1200, height: 630, alt: "A street of colourful European townhouses, each with a different front door" }] },
  twitter: { card: "summary_large_image" },
};
export const viewport: Viewport = { themeColor: "#ffc534", width: "device-width", initialScale: 1, viewportFit: "cover" };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" className={`${display.variable} ${body.variable}`}><body>{children}</body></html>;
}
