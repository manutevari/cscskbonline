export type RecruitmentFieldProfile = {
  applicationStart: RegExp[];
  applicationEnd: RegExp[];
  correctionWindow: RegExp[];
  examDate: RegExp[];
  admitCard: RegExp[];
  result: RegExp[];
  qualification: RegExp[];
  ageLimit: RegExp[];
  fees: RegExp[];
  vacancies: RegExp[];
};

export type RecruitmentEngine = {
  key: string;
  label: string;
  category: string;
  authority: string;
  officialDomains: string[];
  discoveryQuery: string;
  profile: RecruitmentFieldProfile;
};

const common = {
  applicationStart: [/application.{0,30}start/i, /online.{0,20}registration.{0,20}start/i, /आवेदन.{0,20}(प्रारम्भ|प्रारंभ|शुरू)/i],
  applicationEnd: [/last date.{0,30}(apply|application|submission)/i, /closing date/i, /अंतिम तिथि/i],
  correctionWindow: [/correction.{0,20}(window|period|date)/i, /edit window/i, /संशोधन.{0,20}तिथि/i],
  examDate: [/date of examination/i, /exam(ination)? date/i, /परीक्षा.{0,15}तिथि/i],
  admitCard: [/admit card.{0,20}(date|release|available)/i, /hall ticket/i, /प्रवेश पत्र/i],
  result: [/result.{0,20}(date|declaration|declared)/i, /परिणाम/i],
  qualification: [/educational qualification/i, /essential qualification/i, /शैक्षिक योग्यता/i],
  ageLimit: [/age limit/i, /age as on/i, /आयु सीमा/i],
  fees: [/application fee/i, /examination fee/i, /आवेदन शुल्क/i],
  vacancies: [/total vacancies/i, /number of vacancies/i, /रिक्तियां|पदों की संख्या/i],
} satisfies RecruitmentFieldProfile;

const make = (
  key: string, label: string, category: string, authority: string,
  officialDomains: string[], discoveryQuery: string,
  profile: RecruitmentFieldProfile = common,
): RecruitmentEngine => ({ key, label, category, authority, officialDomains, discoveryQuery, profile });

export const RECRUITMENT_ENGINES: RecruitmentEngine[] = [
  make("ssc-cgl","SSC CGL","SSC","Staff Selection Commission",["ssc.gov.in"],"SSC CGL latest official notice notification application schedule vacancies eligibility"),
  make("ssc-chsl","SSC CHSL","SSC","Staff Selection Commission",["ssc.gov.in"],"SSC CHSL latest official notice notification application schedule vacancies eligibility"),
  make("ssc-mts","SSC MTS / Havaldar","SSC","Staff Selection Commission",["ssc.gov.in"],"SSC MTS Havaldar latest official notice notification application schedule"),
  make("ssc-gd","SSC GD Constable","SSC","Staff Selection Commission",["ssc.gov.in"],"SSC GD Constable latest official recruitment notification schedule"),
  make("ssc-cpo","SSC CPO","SSC","Staff Selection Commission",["ssc.gov.in"],"SSC CPO latest official recruitment notification schedule"),
  make("ssc-steno","SSC Stenographer","SSC","Staff Selection Commission",["ssc.gov.in"],"SSC Stenographer latest official notification skill test schedule"),
  make("rrb-ntpc","RRB NTPC","Railway","Railway Recruitment Boards",["rrbapply.gov.in","rrbcdg.gov.in"],"RRB NTPC official CEN notification application exam schedule"),
  make("rrb-group-d","RRB Group D","Railway","Railway Recruitment Boards",["rrbapply.gov.in","rrbcdg.gov.in"],"RRB Group D official CEN notification application exam schedule"),
  make("rrb-alp","RRB ALP","Railway","Railway Recruitment Boards",["rrbapply.gov.in","rrbcdg.gov.in"],"RRB ALP official CEN notification application exam schedule eligibility"),
  make("rrb-technician","RRB Technician","Railway","Railway Recruitment Boards",["rrbapply.gov.in","rrbcdg.gov.in"],"RRB Technician official CEN notification application exam schedule eligibility"),
  make("sbi-po","SBI Probationary Officer (PO)","Banking","State Bank of India",["sbi.co.in"],"SBI Probationary Officer PO careers recruitment notification application schedule"),
  make("sbi-clerk","SBI Junior Associate (Clerk)","Banking","State Bank of India",["sbi.co.in"],"SBI Junior Associate Clerk careers recruitment notification application schedule"),
  make("ibps-po","IBPS PO","Banking","Institute of Banking Personnel Selection",["ibps.in"],"IBPS PO official notification calendar application schedule"),
  make("ibps-csa","IBPS Customer Service Associate (Clerk)","Banking","Institute of Banking Personnel Selection",["ibps.in"],"IBPS Customer Service Associate CSA Clerk official notification calendar"),
  make("rbi-assistant","RBI Assistant","Banking","Reserve Bank of India",["rbi.org.in"],"RBI Assistant recruitment notification application schedule"),
  make("rbi-grade-b","RBI Grade B Officer","Banking","Reserve Bank of India",["rbi.org.in"],"RBI Grade B Officer recruitment notification application schedule"),
  make("lic-aao","LIC Assistant Administrative Officer (AAO)","Insurance","Life Insurance Corporation of India",["licindia.in"],"LIC AAO recruitment notification application schedule"),
  make("lic-assistant","LIC Assistant","Insurance","Life Insurance Corporation of India",["licindia.in"],"LIC Assistant recruitment notification application schedule"),
  make("uppsc-pcs","UPPSC PCS","UP","Uttar Pradesh Public Service Commission",["uppsc.up.nic.in","uppsc.up.gov.in"],"UPPSC PCS official advertisement notification exam calendar"),
  make("upsssc-pet","UPSSSC PET","UP","Uttar Pradesh Subordinate Services Selection Commission",["upsssc.gov.in"],"UPSSSC PET official notification application exam schedule"),
  make("upsssc-lekhpal","UPSSSC Lekhpal","UP","Uttar Pradesh Subordinate Services Selection Commission",["upsssc.gov.in"],"UPSSSC Lekhpal official advertisement notification"),
  make("upsssc-junior-assistant","UPSSSC Junior Assistant","UP","Uttar Pradesh Subordinate Services Selection Commission",["upsssc.gov.in"],"UPSSSC Junior Assistant official advertisement notification"),
  make("up-police-constable","UP Police Constable","UP","Uttar Pradesh Police Recruitment and Promotion Board",["uppbpb.gov.in"],"UP Police Constable official recruitment advertisement notification"),
  make("up-police-si","UP Police Sub-Inspector (SI)","UP","Uttar Pradesh Police Recruitment and Promotion Board",["uppbpb.gov.in"],"UP Police Sub Inspector SI official recruitment advertisement notification"),
  make("ctet","CTET","Teaching","Central Board of Secondary Education",["ctet.nic.in"],"CTET official information bulletin application schedule exam date"),
  make("uptet","UPTET / State TET","Teaching","Uttar Pradesh Examination Regulatory Authority",["updeled.gov.in"],"UPTET official notification information bulletin application exam schedule"),
  make("super-tet-upessc-assistant-teacher","SuperTET / UPESSC Assistant Teacher (Urban)","Teaching","Uttar Pradesh Education Service Selection Commission",["upessc.up.gov.in","apply.upessc.org"],"site:upessc.up.gov.in OR site:apply.upessc.org SuperTET Assistant Teacher Urban Primary Basic Education official advertisement notification application exam date answer key result"),
  make("upessc-tgt-07-2026","UPESSC TGT Recruitment 2026 (Advt. 07/2026)","Teaching","Uttar Pradesh Education Service Selection Commission",["upessc.up.gov.in"],"UPESSC advertisement 07/2026 TGT official notice exam schedule city intimation admit card result"),
  make("teacher-prt","PRT Teacher Recruitment","Teaching","Recruiting education authority",["upessc.up.gov.in","apply.upessc.org","cbse.gov.in"],"PRT teacher recruitment official advertisement notification"),
  make("teacher-tgt","TGT Teacher Recruitment","Teaching","Recruiting education authority",["upessc.up.gov.in","apply.upessc.org","cbse.gov.in"],"TGT teacher recruitment official advertisement notification"),
  make("teacher-pgt","PGT Teacher Recruitment","Teaching","Recruiting education authority",["upessc.up.gov.in","apply.upessc.org","cbse.gov.in"],"PGT teacher recruitment official advertisement notification"),
  make("teacher-prt-tgt-pgt","PRT / TGT / PGT Recruitment","Teaching","Recruiting education authority",["upessc.up.gov.in","apply.upessc.org","cbse.gov.in"],"teacher recruitment PRT TGT PGT official advertisement notification"),
  make("army-agniveer","Army Agniveer Recruitment","Defence","Indian Army",["joinindianarmy.nic.in"],"Indian Army Agniveer recruitment official notification"),
  make("army-tes","Indian Army TES Entry","Defence","Indian Army",["joinindianarmy.nic.in"],"Indian Army Technical Entry Scheme TES official notification"),
  make("navy-agniveer","Navy / Agniveer","Defence","Indian Navy",["joinindiannavy.gov.in"],"Indian Navy Agniveer official recruitment notification"),
  make("airforce-agniveer","Air Force / Agniveer Vayu","Defence","Indian Air Force",["agnipathvayu.cdac.in"],"Agniveervayu official notification application schedule"),
  make("upsc-nda","UPSC NDA / NA","Defence","Union Public Service Commission",["upsc.gov.in"],"UPSC NDA NA official notification examination calendar"),
  make("upsc-cds","UPSC CDS","Defence","Union Public Service Commission",["upsc.gov.in"],"UPSC CDS official notification examination calendar"),
  make("neet-ug","NEET (UG)","Entrance","National Testing Agency",["nta.ac.in"],"NTA NEET UG official information bulletin notification schedule"),
  make("jee-main","JEE (Main)","Entrance","National Testing Agency",["nta.ac.in"],"NTA JEE Main official information bulletin notification schedule"),
  make("cuet-ug","CUET (UG)","Entrance","National Testing Agency",["nta.ac.in"],"NTA CUET UG official information bulletin notification schedule"),
  make("nvs-recruitment","NVS Recruitment","Entrance","Navodaya Vidyalaya Samiti",["navodaya.gov.in"],"Navodaya Vidyalaya Samiti recruitment official notification vacancies"),
  make("jnvst","JNVST Admission","Entrance","Navodaya Vidyalaya Samiti",["navodaya.gov.in"],"JNVST admission official prospectus application schedule"),
  make("up-board","UP Board Exams","School","Uttar Pradesh Madhyamik Shiksha Parishad",["upmsp.edu.in"],"UP Board official examination date sheet notification result"),
  make("cbse-board","CBSE Board Exams","School","Central Board of Secondary Education",["cbse.gov.in"],"CBSE board examination official date sheet notification result"),
  make("icse","ICSE Board Examination","School","Council for the Indian School Certificate Examinations",["cisce.org"],"ICSE Class 10 official examination timetable notification result"),
  make("isc","ISC Board Examination","School","Council for the Indian School Certificate Examinations",["cisce.org"],"ISC Class 12 official examination timetable notification result"),
  make("icse-isc","ICSE / ISC Board Exams","School","Council for the Indian School Certificate Examinations",["cisce.org"],"ICSE ISC official examination date sheet notification result"),
  make("nielit-ccc","NIELIT CCC","Computer","National Institute of Electronics and Information Technology",["nielit.gov.in"],"NIELIT CCC official exam notification schedule"),
  make("mp-cpct","MP CPCT","Computer","Madhya Pradesh Agency for Promotion of Information Technology",["cpct.mp.gov.in"],"MP CPCT official exam notification schedule"),
  make("rscit","RSCIT","Computer","Rajasthan Knowledge Corporation Limited",["rkcl.in"],"RSCIT official exam notification schedule"),
  make("allahabad-high-court","Allahabad High Court Recruitment","Courts","Allahabad High Court",["allahabadhighcourt.in"],"Allahabad High Court recruitment official advertisement notification"),
  make("district-court","District Court Recruitment","Courts","District Courts of India",["ecourts.gov.in"],"District Court recruitment official advertisement notification"),
];

export function getRecruitmentEngine(key: string): RecruitmentEngine | undefined {
  return RECRUITMENT_ENGINES.find((engine) => engine.key === key);
}
