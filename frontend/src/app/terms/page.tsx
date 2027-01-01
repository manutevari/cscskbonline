import Link from "next/link";

export const metadata = {
  title: "Terms of Use | CSCSKB Online",
  description: "Terms governing use of CSCSKB Online, its informational content, digital tools, and assistance features.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>Terms of Use</h1>
      <p><strong>Last updated: December 27, 2026</strong></p>
      <p>These terms apply to your use of CSCSKB Online (cscskb.online), an independently operated website associated with Ankit Tiwari CSC Center in Shikohabad, Uttar Pradesh. By using the website, you agree to these terms. If you do not agree, please discontinue use.</p>
      <h2>Website scope and government services</h2>
      <p>The website provides general information, digital tools, and facilitation guidance. It is not a government department website and does not independently determine eligibility, approve applications, issue certificates, or guarantee government service outcomes. Use the relevant official portal and confirm current requirements with the competent authority.</p>
      <h2>Accuracy and changes</h2>
      <p>Scheme details, eligibility, documents, fees, service availability, recruitment notices, and timelines may change. Content is provided for general guidance without a guarantee of completeness, accuracy, or uninterrupted availability. Verify material details against official sources before acting.</p>
      <h2>Appointments, fees, and user submissions</h2>
      <p>Appointment or inquiry submissions are requests and may require confirmation. Any applicable official fee and center service charge should be disclosed and confirmed before a service is undertaken. You are responsible for providing accurate information and must not submit another person's information without lawful authority.</p>
      <h2>Digital tools and files</h2>
      <p>Tools may be provided for convenience and may have limitations. Where file processing is described as local to your browser, keep your original files and independently verify output quality and compatibility before using or submitting generated documents. Do not use the tools to falsify identity documents, evade official requirements, or infringe others' rights.</p>
      <h2>Acceptable use</h2>
      <p>You must not misuse the website, attempt unauthorized access, interfere with its operation, introduce malicious code, or use it for unlawful, fraudulent, or harmful purposes.</p>
      <h2>Third-party services and links</h2>
      <p>External websites, government portals, hosting, analytics, and other providers may operate under their own terms and privacy notices. CSCSKB Online does not control third-party services and is not responsible for their availability or content.</p>
      <h2>Limitation and changes to these terms</h2>
      <p>To the extent permitted by applicable law, the website and its informational features are provided on an “as available” basis. Nothing in these terms excludes rights or liabilities that cannot legally be excluded. We may update these terms when features or requirements change; the revision date will be updated.</p>
      <h2>Contact</h2>
      <p>Questions: <a href="mailto:support@cscskb.online">support@cscskb.online</a> · <a href="tel:+918937887070">+91 89378 87070</a>.</p>
      <p><Link href="/privacy">Privacy Policy</Link> · <Link href="/disclaimer">Disclaimer</Link> · <Link href="/contact">Contact</Link></p>
    </main>
  );
}
