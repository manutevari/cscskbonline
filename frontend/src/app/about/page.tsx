import Link from "next/link";

export const metadata = {
  title: "About Us | CSCSKB Online",
  description: "Learn about CSCSKB Online, a digital information and assistance platform operated from Shikohabad, Firozabad, Uttar Pradesh.",
};

export default function AboutPage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>About Us</h1>
      <p><strong>Welcome to CSCSKB Online.</strong> CSCSKB Online is a digital information and assistance platform operated from Shikohabad, Firozabad, Uttar Pradesh, India. We aim to make useful digital-service information easier to understand and access.</p>
      <h2>Our purpose</h2>
      <p>Our purpose is to help visitors navigate digital services through clear information, practical guidance, and convenient online tools. We work to keep our content understandable, useful, and updated where possible.</p>
      <h2>What visitors can use this website for</h2>
      <ul>
        <li>General guidance about Common Service Centre (CSC) services and citizen-facing digital services.</li>
        <li>Information about government schemes, forms, certificates, eligibility, and application steps.</li>
        <li>Reference links to relevant official portals so visitors can check current notifications and submit applications with the responsible authority.</li>
        <li>Local service enquiries, appointment/token information where available, and contact details for our Shikohabad centre.</li>
        <li>Browser-based document utilities. These tools are optional conveniences and do not replace official document requirements or verification.</li>
      </ul>
      <h2>How we approach information quality</h2>
      <p>Government rules, eligibility conditions, fees, application windows, and processing timelines can change. Where a topic depends on a current rule or notice, visitors should check the linked official source before applying or paying. We do not promise that every third-party or dynamic feed is continuously available or that an informational page is an official notification.</p>
      <p>We welcome reports of outdated, unclear, or incorrect information. Please contact us with the page URL and a short description of the issue; do not include Aadhaar numbers, OTPs, passwords, bank details, or other sensitive identifiers. We review correction requests and update content when appropriate.</p>
      <h2>Independent platform notice</h2>
      <p>CSCSKB Online is an independently operated informational platform. Unless explicitly stated for a particular service, this website is not a government website and does not claim to represent UIDAI, CSC e-Governance Services India Limited, or any government department. Official decisions and applications remain with the relevant authorities.</p>
      <h2>Our commitment</h2>
      <p>We strive to provide transparent information, a user-friendly experience, and responsible handling of information. Service availability, eligibility, fees, and processing times can vary; visitors should confirm details with the relevant official authority.</p>
      <h2>Contact</h2>
      <p><strong>CSCSKB Online / Ankit Tiwari CSC Center</strong><br />
      Purana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Firozabad, Uttar Pradesh 283135, India<br />
      Phone: +91-8937887070<br />
      Email: <a href="mailto:support@cscskb.online">support@cscskb.online</a> · <a href="mailto:tiwarijicscs@gmail.com">tiwarijicscs@gmail.com</a></p>
      <p><Link href="/contact">Contact Us</Link> · <Link href="/privacy">Privacy Policy</Link> · <Link href="/disclaimer">Disclaimer</Link> · <Link href="/">Home</Link></p>
    </main>
  );
}
