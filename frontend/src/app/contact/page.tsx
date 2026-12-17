import Link from "next/link";

export const metadata = {
  title: "Contact Us | CSCSKB Online",
  description: "Contact CSCSKB Online for website queries and assistance.",
};

export default function ContactPage() {
  return (
    <main style={{ maxWidth: 850, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>Contact Us</h1>
      <p>We welcome questions, feedback, corrections, and queries about CSCSKB Online content and website features.</p>
      <section style={{ border: "1px solid #e5e7eb", borderRadius: 16, padding: 24, margin: "24px 0" }}>
        <h2>CSCSKB Online</h2>
        <p><strong>Email:</strong> <a href="mailto:support@cscskb.online">support@cscskb.online</a> · <a href="mailto:tiwarijicscs@gmail.com">tiwarijicscs@gmail.com</a></p>
        <p><strong>Phone:</strong> <a href="tel:+918937887070">+91 89378 87070</a></p>
        <p><strong>Location:</strong> Shikohabad, Firozabad, Uttar Pradesh, India</p>
        <p>For faster assistance, please describe the page or service you are contacting us about. Do not send passwords, OTPs, Aadhaar numbers, or sensitive banking information by email or phone.</p>
      </section>
      <h2>What you can contact us about</h2>
      <ul>
        <li>Website content corrections or feedback</li>
        <li>Questions about website tools and information</li>
        <li>Privacy-related requests</li>
        <li>Technical issues with a website feature</li>
      </ul>
      <p>We will make reasonable efforts to respond to genuine inquiries. Response times may vary.</p>
      <p><Link href="/about">About Us</Link> · <Link href="/privacy">Privacy Policy</Link> · <Link href="/disclaimer">Disclaimer</Link></p>
    </main>
  );
}
