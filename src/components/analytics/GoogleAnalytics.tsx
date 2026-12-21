import Script from 'next/script';

/**
 * Google Analytics 4. Faqat NEXT_PUBLIC_GA_ID (G-XXXXXXX) berilganda yoqiladi.
 * Sahifa almashinuvlarini GA4 "Enhanced measurement" (brauzer tarixi) o‘zi hisoblaydi.
 */
const GA_ID = process.env.NEXT_PUBLIC_GA_ID?.trim();

export function GoogleAnalytics() {
  if (!GA_ID || !/^G-[A-Z0-9]+$/.test(GA_ID)) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${GA_ID}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
gtag('js',new Date());gtag('config','${GA_ID}',{anonymize_ip:true});`}
      </Script>
    </>
  );
}
