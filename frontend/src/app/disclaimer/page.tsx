import Link from "next/link";

export const metadata = {
  title: "Disclaimer | CSCSKB Online",
  description: "Important scope and accuracy disclaimer for CSCSKB Online.",
};

export default function DisclaimerPage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>Disclaimer</h1>
      <p><strong>Last updated: December 18, 2026</strong></p>
      <p>CSCSKB Online is an independently operated informational and digital assistance website based in Shikohabad, Firozabad, Uttar Pradesh, India. Unless a page expressly states otherwise, this website is not an official government website and is not operated by, affiliated with, or endorsed by CSC e-Governance Services India Limited, UIDAI, or any government department.</p>
      <h2>Information and updates</h2>
      <p>We aim to provide useful, understandable information. Government schemes, recruitment notices, eligibility rules, fees, dates, and procedures can change. Users should verify important details against the relevant official notification or portal before acting. We do not guarantee that all content is complete, current, or free from error.</p>
      <h2>Assistance and outcomes</h2>
      <p>Information and assistance available through this website are provided for general guidance. We cannot guarantee approval, issuance, selection, appointment, or any particular result by a government agency, employer, bank, or third-party provider. Decisions remain with the relevant authority.</p>
      <h2>External websites</h2>
      <p>Links to external websites are provided for convenience. We do not control and are not responsible for their content, availability, policies, or services. Please review the terms and privacy notices of those websites.</p>
      <h2>Fees and service details</h2>
      <p>Where a service has a fee, the applicable amount and terms should be confirmed before proceeding. Do not assume that a fee shown in a general information article is an official government charge unless it is clearly identified and verified against an official source.</p>
      <h2>Use at your discretion</h2>
      <p>Users are responsible for independently checking relevant details and submitting accurate information through authorized channels. Nothing on this website should be treated as legal, financial, or official government advice.</p>
      <h2>Contact</h2>
      <p>For questions or corrections, email <a href="mailto:support@cscskb.online">support@cscskb.online</a> or call +91 89378 87070.</p>
      <p><Link href="/about">About Us</Link> · <Link href="/privacy">Privacy Policy</Link> · <Link href="/contact">Contact</Link></p>
    </main>
  );
}
