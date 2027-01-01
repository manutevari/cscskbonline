export type QualificationMatch = {
  canonical: string;
  abbreviation: string;
  group: string;
  evidence: string;
  rule: "essential" | "desirable" | "mentioned" | "unclear";
  confidence: "high" | "medium";
};

const TERMS: Array<{canonical:string;abbreviation:string;group:string;patterns:RegExp[]}> = [
 {canonical:"Bachelor of Technology",abbreviation:"BTech",group:"Engineering",patterns:[/\\bB\\.?Tech\\.?\\b/i,/बैचलर ऑफ टेक्नोलॉजी/i,/बी\\.?टेक\\.?/i]},
 {canonical:"Bachelor of Engineering",abbreviation:"BE",group:"Engineering",patterns:[/\\bB\\.?E\\.?\\b/i,/बैचलर ऑफ इंजीनियरिंग/i,/बी\\.?ई\\.?/i]},
 {canonical:"Master of Technology",abbreviation:"MTech",group:"Engineering",patterns:[/\\bM\\.?Tech\\.?\\b/i,/मास्टर ऑफ टेक्नोलॉजी/i,/एम\\.?टेक\\.?/i]},
 {canonical:"Master of Engineering",abbreviation:"ME",group:"Engineering",patterns:[/\\bM\\.?E\\.?\\b/i,/मास्टर ऑफ इंजीनियरिंग/i]},
 {canonical:"Bachelor of Business Administration",abbreviation:"BBA",group:"Management",patterns:[/\\bBBA\\b/i,/बैचलर ऑफ बिजनेस एडमिनिस्ट्रेशन/i,/बीबीए/i]},
 {canonical:"Master of Business Administration",abbreviation:"MBA",group:"Management",patterns:[/\\bMBA\\b/i,/मास्टर ऑफ बिजनेस एडमिनिस्ट्रेशन/i,/एमबीए/i]},
 {canonical:"Bachelor of Computer Applications",abbreviation:"BCA",group:"Computer / IT",patterns:[/\\bBCA\\b/i,/बैचलर ऑफ कंप्यूटर एप्लीकेशंस/i,/बीसीए/i]},
 {canonical:"Master of Computer Applications",abbreviation:"MCA",group:"Computer / IT",patterns:[/\\bMCA\\b/i,/मास्टर ऑफ कंप्यूटर एप्लीकेशंस/i,/एमसीए/i]},
 {canonical:"Bachelor of Arts",abbreviation:"BA",group:"Arts / Humanities",patterns:[/\\bB\\.?A\\.?\\b/i,/बैचलर ऑफ आर्ट्स/i,/कला स्नातक/i]},
 {canonical:"Master of Arts",abbreviation:"MA",group:"Arts / Humanities",patterns:[/\\bM\\.?A\\.?\\b/i,/मास्टर ऑफ आर्ट्स/i,/कला स्नातकोत्तर/i]},
 {canonical:"Bachelor of Science",abbreviation:"BSc",group:"Science",patterns:[/\\bB\\.?Sc\\.?\\b/i,/बैचलर ऑफ साइंस/i,/विज्ञान स्नातक/i]},
 {canonical:"Master of Science",abbreviation:"MSc",group:"Science",patterns:[/\\bM\\.?Sc\\.?\\b/i,/मास्टर ऑफ साइंस/i,/विज्ञान स्नातकोत्तर/i]},
 {canonical:"Bachelor of Commerce",abbreviation:"BCom",group:"Commerce",patterns:[/\\bB\\.?Com\\.?\\b/i,/बैचलर ऑफ कॉमर्स/i,/वाणिज्य स्नातक/i]},
 {canonical:"Master of Commerce",abbreviation:"MCom",group:"Commerce",patterns:[/\\bM\\.?Com\\.?\\b/i,/मास्टर ऑफ कॉमर्स/i,/वाणिज्य स्नातकोत्तर/i]},
 {canonical:"Bachelor of Education",abbreviation:"BEd",group:"Teacher Education",patterns:[/\\bB\\.?Ed\\.?\\b/i,/बैचलर ऑफ एजुकेशन/i,/बी\\.?एड\\.?/i,/बीएड/i]},
 {canonical:"Diploma in Elementary Education",abbreviation:"D.El.Ed.",group:"Teacher Education",patterns:[/\\bD\\.?El\\.?Ed\\.?\\b/i,/डिप्लोमा इन एलीमेंट्री एजुकेशन/i,/डी\\.?एल\\.?एड\\.?/i,/डीएलएड/i]},
 {canonical:"Bachelor of Elementary Education",abbreviation:"B.El.Ed.",group:"Teacher Education",patterns:[/\\bB\\.?El\\.?Ed\\.?\\b/i,/बैचलर ऑफ एलीमेंट्री एजुकेशन/i]},
 {canonical:"Master of Education",abbreviation:"MEd",group:"Teacher Education",patterns:[/\\bM\\.?Ed\\.?\\b/i,/मास्टर ऑफ एजुकेशन/i]},
 {canonical:"Bachelor of Laws",abbreviation:"LLB",group:"Law",patterns:[/\\bLL\\.?B\\.?\\b/i,/बैचलर ऑफ लॉ/i,/विधि स्नातक/i]},
 {canonical:"Master of Laws",abbreviation:"LLM",group:"Law",patterns:[/\\bLL\\.?M\\.?\\b/i,/मास्टर ऑफ लॉ/i]},
 {canonical:"Chartered Accountant",abbreviation:"CA",group:"Professional",patterns:[/\\bC\\.?A\\.?\\b/i,/चार्टर्ड अकाउंटेंट/i]},
 {canonical:"Company Secretary",abbreviation:"CS",group:"Professional",patterns:[/\\bCompany Secretary\\b/i,/कंपनी सचिव/i]},
 {canonical:"Cost and Management Accountant",abbreviation:"CMA",group:"Professional",patterns:[/\\bCMA\\b/i,/कॉस्ट एंड मैनेजमेंट अकाउंटेंट/i]},
 {canonical:"Industrial Training Institute Certificate",abbreviation:"ITI",group:"Vocational",patterns:[/\\bITI\\b/i,/औद्योगिक प्रशिक्षण संस्थान/i]},
 {canonical:"Polytechnic Diploma",abbreviation:"Diploma",group:"Vocational",patterns:[/\\bpolytechnic diploma\\b/i,/पॉलिटेक्निक डिप्लोमा/i]},
 {canonical:"Class 10 / Matriculation",abbreviation:"10th",group:"School",patterns:[/\\b(10th|matriculation|SSC)\\b/i,/हाई स्कूल|दसवीं/i]},
 {canonical:"Class 12 / Higher Secondary",abbreviation:"12th",group:"School",patterns:[/\\b(12th|intermediate|higher secondary|HSC)\\b/i,/इंटरमीडिएट|बारहवीं/i]},
 {canonical:"Doctor of Philosophy",abbreviation:"PhD",group:"Research",patterns:[/\\bPh\\.?D\\.?\\b/i,/डॉक्टर ऑफ फिलॉसफी/i,/पीएचडी/i]},
 {canonical:"National Eligibility Test",abbreviation:"NET",group:"Eligibility Test",patterns:[/\\bUGC[- ]?NET\\b|\\bNET\\b/i,/राष्ट्रीय पात्रता परीक्षा/i]},
 {canonical:"Central Teacher Eligibility Test",abbreviation:"CTET",group:"Eligibility Test",patterns:[/\\bCTET\\b/i,/केंद्रीय शिक्षक पात्रता परीक्षा/i]},
 {canonical:"State Teacher Eligibility Test",abbreviation:"TET",group:"Eligibility Test",patterns:[/\\b(State )?TET\\b/i,/राज्य शिक्षक पात्रता परीक्षा/i]},
 {canonical:"Graduate Aptitude Test in Engineering",abbreviation:"GATE",group:"Eligibility Test",patterns:[/\\bGATE\\b/i,/गेट परीक्षा/i]},
];

const ESSENTIAL = /\\b(essential|mandatory|required|must possess|shall possess|minimum qualification)\\b|अनिवार्य|आवश्यक|होना चाहिए|धारण करना अनिवार्य/i;
const DESIRABLE = /\\b(desirable|preferable|preferred|advantageous)\\b|वांछनीय|अधिमान्य|वरीयता/i;

export function inferQualificationMatches(input: unknown): QualificationMatch[] {
 if (typeof input !== "string" || !input.trim()) return [];
 const text = input.normalize("NFKC").replace(/\\s+/g," ").trim();
 const found: QualificationMatch[] = [];
 for (const term of TERMS) {
   const match = term.patterns.map(pattern => pattern.exec(text)).find(Boolean);
   if (!match || match.index === undefined) continue;
   const start = Math.max(0, match.index - 110);
   const end = Math.min(text.length, match.index + match[0].length + 150);
   const evidence = text.slice(start,end).trim();
   const rule = DESIRABLE.test(evidence) ? "desirable" : ESSENTIAL.test(evidence) ? "essential" : "mentioned";
   found.push({canonical:term.canonical,abbreviation:term.abbreviation,group:term.group,evidence,rule,confidence:rule==="mentioned"?"medium":"high"});
 }
 return found;
}

export function qualificationSummary(input: unknown): string {
 const matches = inferQualificationMatches(input);
 if (!matches.length) return "Not stated in extracted text — check official notification.";
 const mandatory = matches.filter(x=>x.rule==="essential").map(x=>x.abbreviation);
 const desirable = matches.filter(x=>x.rule==="desirable").map(x=>x.abbreviation);
 const mentioned = matches.filter(x=>x.rule==="mentioned").map(x=>x.abbreviation);
 const parts = [
   mandatory.length ? "Essential: "+mandatory.join(", ") : "",
   desirable.length ? "Desirable: "+desirable.join(", ") : "",
   mentioned.length ? "Mentioned (requirement not inferred): "+mentioned.join(", ") : "",
 ].filter(Boolean);
 return parts.join(" | ");
}
