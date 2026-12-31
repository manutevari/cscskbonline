import Link from "next/link";

export const metadata = {
  title: "Privacy Policy | CSCSKB Online",
  description: "Privacy notice and personal data request information for CSCSKB Online.",
};

export default function PrivacyPolicyPage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>Privacy Policy & Personal Data Notice</h1>
      <p><strong>Last updated: January 1, 2027</strong></p>
      <p>CSCSKB Online (cscskb.online), operated as a privately managed website by Ankit Tiwari CSC Center in Shikohabad, explains below how personal data may be handled when you visit the website, contact us, use an appointment/token feature, or submit a privacy request. This website is not a government website; links to government portals are external.</p>

      <h2>Who is responsible for website data?</h2>
      <p>For personal data collected directly through this website, CSCSKB Online is responsible for deciding the purposes and means of processing. For a service accessed through an external government portal, that portal or its relevant provider may separately determine how data is handled.</p>

      <h2>Personal data that may be collected</h2>
      <ul>
        <li>Contact/request details you choose to provide, such as name, email address, mobile number, message, and appointment or token details.</li>
        <li>Technical and usage data processed by hosting/security services, such as IP address, browser/device details, request logs, and pages accessed.</li>
        <li>Cookie or similar identifiers, where enabled by site functionality, analytics, or advertising providers.</li>
      </ul>
      <p>We aim to request only information reasonably needed for the feature or inquiry. Do not send Aadhaar numbers, OTPs, passwords, UPI PINs, bank credentials, or sensitive identity documents through general website forms, chat, email, or phone. Use an authorized official service flow only where the relevant service specifically requires it.</p>

      <h2>Data categories and purpose-specific use</h2>
      <p>The information requested depends on the feature you choose. We do not require a website account merely to read public recruitment notices.</p>
      <ul>
        <li><strong>Privacy and contact requests:</strong> name (optional), email or mobile number, request category and the details you choose to provide. Used only to verify, respond to and document your request.</li>
        <li><strong>Appointment/token services:</strong> contact and appointment details you submit, used to schedule, administer and communicate about that appointment.</li>
        <li><strong>Security and diagnostics:</strong> IP address, timestamps, device/browser information and request logs, used to secure the service, investigate abuse and maintain reliability.</li>
        <li><strong>Recruitment notices:</strong> public notice information from official sources, such as notice text, recruitment dates, age limits, fees and qualifications. These are public institutional records; we do not need applicants' Aadhaar, bank details, passwords or application credentials to publish a notice.</li>
        <li><strong>Analytics/advertising:</strong> cookie or online identifiers may be processed only where the relevant tools are enabled and applicable consent/choice requirements have been met.</li>
      </ul>

      <h2>Purposes of processing</h2>
      <ul>
        <li>Responding to questions, feedback, corrections, and requests for assistance.</li>
        <li>Operating appointment/token features and communicating about the request submitted.</li>
        <li>Maintaining site functionality, security, preventing misuse, and diagnosing errors.</li>
        <li>Measuring website usage or delivering advertising, if the relevant analytics/advertising tools are enabled.</li>
        <li>Meeting applicable legal obligations and handling privacy requests.</li>
      </ul>

      <h2>Cookies, analytics, and advertising</h2>
      <p>Cookies or similar technologies may be used for essential functionality, security, analytics, and advertising. Google Analytics and Google AdSense may be enabled on the website; the actual use depends on configuration. Third-party providers may process data under their own terms and privacy notices. You can manage browser cookie settings and use available Google privacy/ad controls. Where consent is legally required for a non-essential technology, it should be obtained before that technology is activated.</p>

      <h2>Sharing and service providers</h2>
      <p>Personal data may be processed by website hosting, database, security, analytics, advertising, email, or other technical providers when needed for the purposes described above. We do not claim that no third-party processing occurs. Data may also be disclosed when required by applicable law. External government/service portals are governed by their own notices and practices.</p>

      <h2>Lawful basis, choices and withdrawal</h2>
      <p>Where processing is based on consent, we will seek a clear, specific and informed choice for the stated purpose and provide a way to withdraw it. Withdrawal will be made available through the same channel or a comparably easy channel and will not affect processing already lawfully carried out. Where processing is necessary for a service you request or to meet a legal obligation, we will explain that purpose and retain only what is required. Do not submit another person's personal data unless you are authorised to do so.</p>

      <h2>Retention and security</h2>
      <p>We retain personal data only for the period reasonably necessary for the stated purpose, to handle a request, maintain security, or comply with law. We periodically review retention and securely erase or de-identify data when it is no longer required, unless a legal hold or statutory recordkeeping duty applies. Recruitment notice content sourced from official public websites is kept separately from personal contact/request data. Reasonable technical and organisational safeguards are used; however, no internet transmission or storage method can be guaranteed absolutely secure.</p>

      <h2>Your privacy rights and how to submit a request</h2>
      <p>Subject to applicable law and verification, you may request information about personal data processed by us, correction or updating, deletion where applicable, or raise a grievance about its handling. You may also withdraw consent for processing based on consent; withdrawal does not affect processing already carried out lawfully, and some records may need to be retained under law.</p>
      <p>Use our <Link href="/privacy/data-deletion">Personal Data Request form</Link> to request access/correction or deletion. Do not include sensitive identifiers in the request. We may contact you to verify identity and will review the request before taking action; submitting the form does not trigger automatic deletion.</p>

      <h2>Grievance redressal and privacy contact</h2>
      <p>For privacy questions or grievances, contact the website operator at <a href="mailto:support@cscskb.online">support@cscskb.online</a> or call <a href="tel:+918937887070">+91 89378 87070</a>. Please describe the issue and the relevant website feature without sending sensitive personal data. We aim to acknowledge privacy grievances within 7 working days and resolve them within 30 days, subject to identity verification, complexity and applicable law. This contact is the website’s privacy/grievance contact; we do not represent it as a formally appointed Data Protection Officer.</p>

      <h2>Children</h2>
      <p>Website features are not intended to knowingly collect children’s personal data without the legally required conditions and safeguards. If you believe a child’s personal data was submitted improperly, contact us using the details above so we can review it.</p>

      <h2>External links</h2>
      <p>Links to third-party websites are provided for convenience. We do not control their content, cookies, or privacy practices; review their notices before using them.</p>

      <h2>Policy updates</h2>
      <p>This notice may be updated when website features, data practices, or applicable requirements change. The date above identifies the latest revision.</p>

      <p><Link href="/about">About Us</Link> · <Link href="/contact">Contact</Link> · <Link href="/privacy/data-deletion">Personal Data Request</Link> · <Link href="/disclaimer">Disclaimer</Link> · <Link href="/">Home</Link></p>
    </main>
  );
}
