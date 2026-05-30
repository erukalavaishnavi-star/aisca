import './globals.css';

export const metadata = {
  title: 'AI Complaint Summary Assistant',
  description: 'AI-Powered Triage and Analytics for Logistics Logistics & Transport Operations',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap" rel="stylesheet" />
      </head>
      <body className="font-sans antialiased text-slate-100 bg-slate-950">
        {children}
      </body>
    </html>
  );
}
