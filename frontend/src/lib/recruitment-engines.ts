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
  make("rrb-alp-tech","RRB ALP / Technician","Railway","Railway Recruitment Boards",["rrbapply.gov.in","rrbcdg.gov.in"],"RRB ALP Technician official CEN notification schedule"),
  make("sbi-po-clerk","SBI PO / Clerk","Banking","State Bank of India",["sbi.co.in"],"SBI PO Clerk careers recruitment notification application schedule"),
  make("ibps-po-clerk","IBPS PO / Clerk","Banking","Institute of Banking Personnel Selection",["ibps.in"],"IBPS PO Clerk official notification calendar application schedule"),
  make("rbi-assistant-gradeb","RBI Assistant / Grade B","Banking","Reserve Bank of India",["rbi.org.in"],"RBI Assistant Grade B opportunities recruitment notification"),
  make("lic-aao","LIC AAO / Assistant","Insurance","Life Insurance Corporation of India",["licindia.in"],"LIC AAO Assistant careers recruitment notification"),
  make("uppsc-pcs","UPPSC PCS","UP","Uttar Pradesh Public Service Commission",["uppsc.up.nic.in","uppsc.up.gov.in"],"UPPSC PCS official advertisement notification exam calendar"),
  make("upsssc-pet","UPSSSC PET","UP","Uttar Pradesh Subordinate Services Selection Commission",["upsssc.gov.in"],"UPSSSC PET official notification application exam schedule"),
  make("upsssc-lekhpal-ja","UPSSSC Lekhpal / Junior Assistant","UP","Uttar Pradesh Subordinate Services Selection Commission",["upsssc.gov.in"],"UPSSSC Lekhpal Junior Assistant official advertisement notification"),
  make("up-police","UP Police Constable / SI","UP","Uttar Pradesh Police Recruitment and Promotion Board",["uppbpb.gov.in"],"UP Police Constable SI official recruitment advertisement notification"),
  make("ctet","CTET","Teaching","Central Board of Secondary Education",["ctet.nic.in"],"CTET official information bulletin application schedule exam date"),
  make("uptet","UPTET / State TET","Teaching","Uttar Pradesh Examination Regulatory Authority",["updeled.gov.in"],"UPTET official notification information bulletin application exam schedule"),
  make("super-tet-upessc-assistant-teacher","SuperTET / UPESSC Assistant Teacher (Urban)","Teaching","Uttar Pradesh Education Service Selection Commission",["upessc.up.gov.in","apply.upessc.org"],"site:upessc.up.gov.in OR site:apply.upessc.org SuperTET Assistant Teacher Urban Primary Basic Education official advertisement notification application exam date answer key result"),
  make("teacher-prt-tgt-pgt","PRT / TGT / PGT Recruitment","Teaching","Recruiting education authority",["upessc.up.gov.in","apply.upessc.org","cbse.gov.in"],"teacher recruitment PRT TGT PGT official advertisement notification"),
  make("army-agniveer-tes","Army Agniveer / TES","Defence","Indian Army",["joinindianarmy.nic.in"],"Indian Army Agniveer TES official recruitment notification"),
  make("navy-agniveer","Navy / Agniveer","Defence","Indian Navy",["joinindiannavy.gov.in"],"Indian Navy Agniveer official recruitment notification"),
  make("airforce-agniveer","Air Force / Agniveer Vayu","Defence","Indian Air Force",["agnipathvayu.cdac.in"],"Agniveervayu official notification application schedule"),
  make("nda-cds","NDA / CDS","Defence","Union Public Service Commission",["upsc.gov.in"],"UPSC NDA CDS official notification examination calendar"),
  make("neet-jee-cuet","NEET / JEE / CUET","Entrance","National Testing Agency",["nta.ac.in"],"NTA NEET JEE CUET official information bulletin notification"),
  make("nvs-jnvst","NVS / JNVST","Entrance","Navodaya Vidyalaya Samiti",["navodaya.gov.in"],"NVS JNVST official admission notification prospectus"),
  make("school-boards","UP Board / CBSE / ICSE","School","School examination boards",["upmsp.edu.in","cbse.gov.in"],"official board examination notification date sheet result"),
  make("ccc-cpct-rscit","CCC / CPCT / RSCIT","Computer","Exam conducting authority",["nielit.gov.in","cpct.mp.gov.in","rkcl.in"],"CCC CPCT RSCIT official exam notification schedule"),
  make("court-recruitment","High Court / District Court","Courts","Court recruitment authorities",["allahabadhighcourt.in","sci.gov.in"],"High Court district court recruitment official advertisement notification"),
];

export function getRecruitmentEngine(key: string): RecruitmentEngine | undefined {
  return RECRUITMENT_ENGINES.find((engine) => engine.key === key);
}
