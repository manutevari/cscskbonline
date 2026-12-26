import Link from "next/link";

export const metadata = {
  title: "PAN Card Documents & Application Guide (2026) | CSCSKB Online",
  description: "A practical guide to PAN application documents, new PAN Form 93/94, PAN correction Form CR-01/CR-02, name change proof, and official application links.",
};

export default function PanCardDocumentsPage() {
  return (
    <main style={{ maxWidth: 900, margin: "0 auto", padding: "48px 24px", lineHeight: 1.8 }}>
      <nav style={{ marginBottom: 24 }}><Link href="/">← Home</Link></nav>
      <h1>PAN Card: Documents Required and Application Guide</h1>
      <p>This guide explains the usual document categories and the key checks for an Indian PAN application. The exact requirements depend on applicant type, the application form, and the correction requested. Always follow the current checklist shown by the authorized PAN service provider.</p>

      <h2>1. Choose the correct application</h2>
      <ul>
        <li><strong>New PAN:</strong> For a person or entity that has never been allotted a PAN. Protean's current guidance lists Form 93 for Indian individuals and Form 94 for Indian non-individual entities.</li>
        <li><strong>PAN correction/change:</strong> For an existing PAN holder who needs data updated. Current Protean guidance lists Form CR-01 for individuals and CR-02 for non-individuals. The PAN number remains the same.</li>
        <li><strong>Reprint:</strong> If PAN details are already correct and only a replacement card is required, use the reprint option instead of requesting a correction.</li>
      </ul>
      <p><strong>Important:</strong> Never apply for a second PAN if one has already been allotted. Use the existing PAN for correction or reprint.</p>

      <h2>2. Document categories for an individual</h2>
      <p>Depending on the chosen mode and current rules, applicants may need documents covering these categories:</p>
      <ul>
        <li><strong>Proof of identity (POI):</strong> A prescribed identity document such as Aadhaar, passport, driving licence, or voter identity card, as accepted in the relevant checklist.</li>
        <li><strong>Proof of address (POA):</strong> A prescribed address document for the communication/residential address entered in the application.</li>
        <li><strong>Proof of date of birth (DOB):</strong> A document from the currently accepted DOB list that clearly shows the applicant's date of birth.</li>
        <li><strong>Existing PAN proof (for correction/reprint):</strong> PAN card or PAN allotment/intimation proof, where requested.</li>
        <li><strong>Proof supporting the requested change:</strong> For example, a corrected identity document or a specific name-change document.</li>
      </ul>
      <p>One document may satisfy more than one category only where the official checklist permits it. Make sure the name and other details in the application match the supporting proofs; discrepancies can lead to a query or rejection.</p>

      <h2>3. Name correction or surname change after marriage</h2>
      <p>For a name change after marriage, Protean's published correction FAQ lists supporting options such as a marriage certificate, marriage invitation card, Gazette publication, passport showing the husband's name, or a certificate from a Gazetted Officer. The service provider may require a particular proof based on the case.</p>
      <p>If the applicant's documents show different spellings or surnames, do not guess which name to enter. Review the official correction checklist and use documentary evidence supporting the exact requested name. PAN correction is for the PAN holder's own particulars; do not enter a spouse's name in the father's-name field.</p>

      <h2>4. Paperless versus physical submission</h2>
      <p>Some application modes use Aadhaar-based e-KYC/e-Sign or another digital verification method and may not require sending paper documents. Other modes may require signed acknowledgement and supporting documents to be submitted physically. Confirm the instructions for the specific application before submitting or dispatching anything.</p>

      <h2>5. Before submitting: quick checklist</h2>
      <ul>
        <li>Confirm whether the applicant already has a PAN.</li>
        <li>Select the correct application type and applicant category.</li>
        <li>Check identity, address, and DOB proof requirements against the official list.</li>
        <li>For a correction, select only the field(s) that need changing and attach supporting proof.</li>
        <li>Review spelling, date of birth, communication address, and contact details.</li>
        <li>Save the acknowledgement/token number and payment receipt for tracking.</li>
      </ul>

      <h2>6. Official references</h2>
      <ul>
        <li><a href="https://www.incometaxindia.gov.in/en/tax-services/apply-for-pan" target="_blank" rel="noopener noreferrer">Income Tax Department — Apply for PAN</a></li>
        <li><a href="https://tinpan.proteantech.in/services/pan/pan-index" target="_blank" rel="noopener noreferrer">Protean — PAN application and current forms</a></li>
        <li><a href="https://tinpan.proteantech.in/services/pan/documents-required.html" target="_blank" rel="noopener noreferrer">Protean — Documents required</a></li>
        <li><a href="https://tinpan.proteantech.in/faqs/pan/faq-pan-reqfornewpan.html" target="_blank" rel="noopener noreferrer">Protean — PAN correction FAQ and supporting proofs</a></li>
      </ul>

      <h2>Disclaimer</h2>
      <p>This is general informational guidance, not a government-issued checklist or a guarantee of approval. PAN forms, rules, accepted documents, and fees may change. Verify the latest instructions on the official Income Tax Department or authorized PAN service provider website before applying.</p>
      <p><Link href="/contact">Contact CSCSKB Online</Link> · <Link href="/disclaimer">Disclaimer</Link> · <Link href="/privacy">Privacy Policy</Link></p>
    </main>
  );
}
