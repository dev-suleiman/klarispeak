import type {Metadata} from "next";
import "./globals.css";
import {Providers} from "@/components/layout/Providers";

export const metadata: Metadata = {
	title: {default: "KlariSpeak", template: "%s | KlariSpeak"},
	description:
		"Practice presentations to live audiences. Get structured feedback. Grow with AI coaching.",
	openGraph: {
		title: "KlariSpeak — Perfect Your Presentation. Practice with AI Coaching.",
		description:
			"Join KlariSpeak: the platform where presenters practice with real AI coaching and get honest feedback.",
		type: "website",
	},
};

export default function RootLayout({children}: {children: React.ReactNode}) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<link rel="preconnect" href="https://fonts.googleapis.com" />
				<link
					rel="preconnect"
					href="https://fonts.gstatic.com"
					crossOrigin="anonymous"
				/>
				<link
					href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
					rel="stylesheet"
				/>
			</head>
			<body>
				<Providers>{children}</Providers>
			</body>
		</html>
	);
}
