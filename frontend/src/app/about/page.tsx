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
      <h2>Information and assistance</h2>
      <p>The website provides information and assistance related to Common Service Centre (CSC) services, online appointments and token booking, government schemes, forms and certificates, and other citizen-facing digital services. Service availability, eligibility, fees, and processing times can vary; visitors should confirm details with the relevant official authority.</p>
      <h2>Independent platform notice</h2>
      <p>CSCSKB Online is an independently operated informational platform. Unless explicitly stated for a particular service, this website is not a government website and does not claim to represent UIDAI, CSC e-Governance Services India Limited, or any government department. Official decisions and applications remain with the relevant authorities.</p>
      <h2>Our commitment</h2>
      <p>We strive to provide transparent information, a user-friendly experience, and responsible handling of information. If you find an error or have a suggestion, please contact us.</p>
      <h2>Contact</h2>
      <p><strong>CSCSKB Online / Ankit Tiwari CSC Center</strong><br />
      Purana Bijli Office, Agra Road, near Roadways Bus Stand, Shikohabad, Firozabad, Uttar Pradesh 283135, India<br />
      Phone: +91-8937887070<br />
      Email: support@cscskb.online · tiwarijicscs@gmail.com</p>
      <p><Link href="/privacy">Privacy Policy</Link> · <Link href="/">Home</Link></p>
    </main>
  );
}
