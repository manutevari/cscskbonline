import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | CSCSKB Online",
  description: "Privacy information for visitors using CSCSKB Online.",
};

export default function PrivacyPolicyPage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>Privacy Policy</h1>
      <p><strong>Last updated: December 18, 2026</strong></p>
      <p>This Privacy Policy explains how CSCSKB Online (“we”, “our”, or “the website”) may collect, use, and protect information when you visit cscskb.online or use its tools and services.</p>
      <h2>Information you provide</h2>
      <p>If you contact us, request assistance, or use an appointment or token feature, you may provide information such as your name, phone number, email address, appointment details, or the information you choose to include in your message. Please do not submit Aadhaar numbers, passwords, OTPs, bank details, or other sensitive personal information through general contact forms or messages unless a specific authorized process expressly requires it.</p>
      <h2>Information collected automatically</h2>
      <p>Like many websites, our hosting, security, analytics, or advertising services may process technical information such as browser type, device information, pages visited, approximate location derived from IP address, and usage events. The exact information depends on the services enabled on the website.</p>
      <h2>Cookies, analytics and advertising</h2>
      <p>The website may use cookies or similar technologies for functionality, analytics, security, and advertising. Google Analytics and Google AdSense may be used on this website. These providers may use cookies or other identifiers in accordance with their own policies. You can manage cookies through your browser settings and review Google’s privacy and advertising controls.</p>
      <h2>How information may be used</h2>
      <ul>
        <li>To provide requested information, tools, appointments, or assistance.</li>
        <li>To respond to inquiries and communicate about a request.</li>
        <li>To maintain website security, troubleshoot issues, and improve usability.</li>
        <li>To understand website usage and support advertising where enabled.</li>
        <li>To comply with applicable legal obligations.</li>
      </ul>
      <h2>Sharing and service providers</h2>
      <p>We do not sell personal information as a business practice. Information may be processed by hosting, analytics, advertising, communication, or technical service providers when necessary to operate the website, or disclosed when required by law. A request involving an external government or service portal may be subject to that provider’s own privacy terms.</p>
      <h2>Data security and retention</h2>
      <p>We take reasonable steps to protect information, but no internet transmission or storage system can be guaranteed completely secure. Information is retained only as reasonably needed for the purpose of the request, website operations, or applicable legal requirements.</p>
      <h2>Your choices and requests</h2>
      <p>You may contact us to ask about, correct, or request deletion of information you have provided, subject to applicable law and legitimate operational requirements. You may also control cookies through your browser.</p>
      <h2>Children’s privacy</h2>
      <p>This website is not intended to knowingly collect personal information from children without appropriate permission. If you believe a child has submitted information to us, please contact us.</p>
      <h2>Third-party links</h2>
      <p>Our pages may link to external websites. We are not responsible for their content or privacy practices. Please review their policies separately.</p>
      <h2>Changes to this policy</h2>
      <p>We may update this policy as website features or practices change. The “Last updated” date indicates the latest revision.</p>
      <h2>Contact</h2>
      <p>For privacy questions, contact CSCSKB Online at <a href="mailto:support@cscskb.online">support@cscskb.online</a> or call +91-8937887070.</p>
      <p><Link href="/about">About Us</Link> · <Link href="/contact">Contact</Link> · <Link href="/">Home</Link></p>
    </main>
  );
}
