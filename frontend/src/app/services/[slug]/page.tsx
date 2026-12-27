import Link from "next/link";
import { notFound } from "next/navigation";

const SERVICE_PAGES = {
  "aadhaar-update-shikohabad": {
    title: "Aadhaar Services & Update Guidance in Shikohabad",
    description: "Aadhaar update and enrollment guidance at Ankit Tiwari CSC Center, Shikohabad. Confirm service availability and authorized procedures before visiting.",
    h1: "Aadhaar Services in Shikohabad",
    intro: "Find local guidance for Aadhaar-related services and understand how to use official UIDAI channels. Specific updates may only be performed at authorized centers and availability can vary.",
    bullets: ["Check the official UIDAI portal for the requested update and current requirements.", "Bring original supporting documents where the official process requires them.", "Never share your Aadhaar OTP, password, or biometric information through unofficial forms or chat.", "Confirm whether the specific Aadhaar service is available at this center before visiting."],
    official: "https://uidai.gov.in/",
  },
  "pan-card-shikohabad": {
    title: "PAN Card Application & Correction Assistance | Shikohabad",
    description: "PAN application, correction, and document guidance at Ankit Tiwari CSC Center in Shikohabad. Verify current fees and requirements with official providers.",
    h1: "PAN Card Services in Shikohabad",
    intro: "Get general assistance understanding PAN applications and corrections. Application requirements depend on applicant category and the selected official provider.",
    bullets: ["Review current application or correction requirements from the official PAN service provider.", "Prepare identity, date-of-birth, and address evidence as applicable to the applicant.", "Check the current official fee and service charge before submission.", "Keep acknowledgement details safely and track status using the provider's official channel."],
    official: "https://www.incometax.gov.in/",
  },
  "up-certificates-shikohabad": {
    title: "Income, Caste, Domicile & EWS Certificate Guidance | Shikohabad",
    description: "Guidance for Uttar Pradesh income, caste, domicile and EWS certificate applications through official channels with local CSC assistance in Shikohabad.",
    h1: "UP Certificates: Income, Caste, Domicile & EWS",
    intro: "Learn about certificate application assistance for Uttar Pradesh residents. The competent authority determines eligibility, documents, fees, and issuance.",
    bullets: ["Choose the correct certificate and application category on the official UP portal.", "Document requirements vary by certificate and applicant circumstances.", "Ensure all submitted details and supporting documents are accurate.", "Verify application status and any additional requirements with the issuing authority."],
    official: "https://edistrict.up.gov.in/",
  },
  "pm-kisan-ayushman-shikohabad": {
    title: "PM-KISAN & Ayushman Bharat Card Guidance | Shikohabad",
    description: "Local guidance for PM-KISAN and Ayushman Bharat eligibility and application workflows in Shikohabad. Verify eligibility through official government portals.",
    h1: "PM-KISAN & Ayushman Card Guidance",
    intro: "Explore basic guidance for welfare scheme workflows. Eligibility and beneficiary status are determined by official scheme systems, not by this website.",
    bullets: ["Check PM-KISAN beneficiary and eligibility information using the official portal.", "Check Ayushman Bharat eligibility using official beneficiary services.", "Use only official or authorized channels for e-KYC and application submissions.", "Do not share OTPs, bank credentials, or sensitive identity data in general website forms."],
    official: "https://pmkisan.gov.in/",
  },
  "voter-id-shikohabad": {
    title: "Voter ID Application & Correction Guidance | Shikohabad",
    description: "Voter registration, voter ID correction and electoral services guidance in Shikohabad. Confirm the current process through Election Commission resources.",
    h1: "Voter ID Services in Shikohabad",
    intro: "Get general guidance for voter registration and record corrections. Final processing is handled by the Election Commission and designated electoral authorities.",
    bullets: ["Use the official voter services portal to select the correct form.", "Review current accepted identity, age, and residence documents.", "Submit accurate information and track the application on the official portal.", "For electoral roll disputes or status, contact the relevant electoral authority."],
    official: "https://voters.eci.gov.in/",
  },
} as const;

type ServiceSlug = keyof typeof SERVICE_PAGES;

export function generateStaticParams() {
  return Object.keys(SERVICE_PAGES).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = SERVICE_PAGES[slug as ServiceSlug];
  if (!page) return {};
  return { title: page.title, description: page.description, alternates: { canonical: `/services/${slug}` } };
}

export default async function ServiceLandingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const page = SERVICE_PAGES[slug as ServiceSlug];
  if (!page) notFound();
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "40px 24px", lineHeight: 1.8 }}>
      <nav><Link href="/">← Home</Link> · <Link href="/contact">Contact</Link></nav>
      <h1>{page.h1}</h1>
      <p>{page.intro}</p>
      <h2>Service guidance</h2>
      <ul>{page.bullets.map((item) => <li key={item}>{item}</li>)}</ul>
      <p><strong>Official information:</strong> <a href={page.official} target="_blank" rel="noopener noreferrer">{page.official}</a></p>
      <h2>Local assistance</h2>
      <p>Ankit Tiwari CSC Center, Purana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Uttar Pradesh 283135.</p>
      <p>Phone: <a href="tel:+918937887070">+91 89378 87070</a> · Email: <a href="mailto:support@cscskb.online">support@cscskb.online</a></p>
      <p>Confirm availability, eligibility, official charges, required documents, and processing timelines before visiting. This site is an independent information and assistance service, not a government portal.</p>
      <p><Link href="/disclaimer">Disclaimer</Link> · <Link href="/privacy">Privacy Policy</Link> · <Link href="/terms">Terms of Use</Link></p>
    </main>
  );
}
