# Master Education Qualification Reference — Recruitment Intelligence

## Purpose and evidence policy
This reference standardizes qualification names for search, filtering and notice extraction. It does **not** decide candidate eligibility. A qualification is labelled **Essential/Mandatory** only when the official notification explicitly uses mandatory wording. A qualification merely mentioned in a notice remains **Mentioned — requirement not inferred**.

## Qualification catalogue (English canonical names)

### School and foundational
- Class 10 / Secondary School Certificate (SSC) / Matriculation
- Class 12 / Higher Secondary Certificate (HSC) / Intermediate
- Class 12 subject combinations: Science, Commerce, Arts/Humanities, Vocational (capture each subject exactly)
- National Institute of Open Schooling (NIOS) Senior Secondary / Secondary (verify equivalence)

### Vocational and technical
- Industrial Training Institute (ITI) Certificate (capture trade and NCVT/SCVT)
- National Trade Certificate (NTC)
- National Apprenticeship Certificate (NAC)
- Polytechnic Diploma (capture branch)
- Advanced Diploma / Post Diploma
- National Skills Qualifications Framework (NSQF) qualification (capture level and awarding body)
- Apprenticeship / trade certificate (capture completion and experience rules)

### Undergraduate degrees
- Bachelor of Arts (BA)
- Bachelor of Science (BSc)
- Bachelor of Commerce (BCom)
- Bachelor of Business Administration (BBA)
- Bachelor of Computer Applications (BCA)
- Bachelor of Technology (BTech; capture branch)
- Bachelor of Engineering (BE; capture branch)
- Bachelor of Education (BEd)
- Diploma in Elementary Education (D.El.Ed.)
- Bachelor of Elementary Education (B.El.Ed.)
- Bachelor of Physical Education (B.P.Ed.)
- Bachelor of Laws (LLB)
- Bachelor of Pharmacy (BPharm)
- Bachelor of Nursing (BSc Nursing) / General Nursing and Midwifery (GNM)
- Bachelor of Architecture (BArch)
- Bachelor of Design (BDes)
- Bachelor of Fine Arts (BFA)
- Bachelor of Social Work (BSW)
- Bachelor of Hotel Management (BHM)
- Bachelor of Agriculture (BSc Agriculture)
- Bachelor of Veterinary Science (BVSc)

### Postgraduate degrees
- Master of Arts (MA)
- Master of Science (MSc)
- Master of Commerce (MCom)
- Master of Business Administration (MBA; capture specialization)
- Post Graduate Diploma in Management (PGDM; equivalence to MBA must be verified, never assumed)
- Master of Computer Applications (MCA)
- Master of Technology (MTech; capture branch)
- Master of Engineering (ME; capture branch)
- Master of Education (MEd)
- Master of Laws (LLM)
- Master of Physical Education (M.P.Ed.)
- Master of Pharmacy (MPharm)
- Master of Public Health (MPH)
- Master of Social Work (MSW)
- Master of Design (MDes)
- Master of Fine Arts (MFA)
- Master of Architecture (MArch)
- Master of Planning (MPlan)
- Master of Agriculture / Veterinary and allied postgraduate degrees (capture exact title)

### Research and doctoral
- Master of Philosophy (MPhil; include only where currently accepted/required)
- Doctor of Philosophy (PhD)
- Doctor of Science (DSc)
- Doctor of Literature (DLitt)
- Post-doctoral qualification / fellowship (capture field, duration and institution)

### Professional and regulated qualifications
- Chartered Accountant (CA)
- Cost and Management Accountant (CMA)
- Company Secretary (CS)
- Chartered Financial Analyst (CFA)
- Certified Public Accountant (CPA)
- MBBS, BDS, BAMS, BHMS, BUMS, BSMS
- MD, MS, Diplomate of National Board (DNB), DM, MCh
- Registered Nurse / Registered Pharmacist / other statutory registration (record separately from degree)

### Eligibility tests (not academic degrees)
- University Grants Commission National Eligibility Test (UGC-NET)
- State Eligibility Test (SET / SLET)
- Central Teacher Eligibility Test (CTET)
- State Teacher Eligibility Test (TET)
- Graduate Aptitude Test in Engineering (GATE)

### Integrated / combined / equivalence
- BA-LLB, BBA-LLB, BCom-LLB
- BA-BEd, BSc-BEd, integrated teacher-education programmes
- Integrated BTech-MTech, BS-MS, MSc-PhD
- Dual degree / double major (capture both awards)
- Foreign / distance / online / part-time / lateral-entry qualification (verify recognition and notice-specific acceptance)

## Hindi-to-English terminology
| Hindi wording | Standard English |
|---|---|
| शैक्षिक योग्यता | Educational Qualification |
| अनिवार्य शैक्षिक योग्यता | Essential / Mandatory Educational Qualification |
| न्यूनतम शैक्षिक अर्हता | Minimum Educational Eligibility |
| वांछनीय योग्यता | Desirable Qualification |
| अधिमान्य योग्यता | Preferential Qualification |
| समकक्ष योग्यता | Equivalent Qualification |
| किसी मान्यता प्राप्त विश्वविद्यालय से | From a recognized university |
| किसी भी विषय में स्नातक | Bachelor's degree in any discipline |
| संबंधित विषय में स्नातकोत्तर | Postgraduate degree in the relevant subject |
| न्यूनतम 50 प्रतिशत अंक | At least 50% marks |
| और | AND — both conditions apply |
| अथवा / या | OR — either stated route may apply |
| पंजीकरण अनिवार्य | Registration is mandatory |

## Notification extraction contract
For every distinct post, store:
1. Original qualification sentence verbatim in the notice language.
2. English translation (preserve AND/OR, conditions, exceptions, marks and experience).
3. Canonical qualification name(s), branch/subject/specialization.
4. Classification: Essential / Desirable / Preferred / Alternative / Equivalent / Mentioned / Not stated.
5. Exact combination, e.g. “MBA in Finance AND a bachelor's degree AND 2 years' post-qualification experience” only if the notice says all three.
6. Minimum marks/CGPA, duration, experience and statutory registration.
7. Official notice URL, publication date, PDF page, section/paragraph and retrieval date.
8. Corrigendum history and review status.

## Inference safeguards
- A detected term such as MBA, BTech or BCA is not automatically mandatory.
- “AND” must not be converted to “OR”, and vice versa.
- PGDM is not automatically MBA-equivalent.
- NET, CTET, TET and GATE are eligibility tests, not degrees.
- Preserve the original excerpt beside the English normalization.
- If the source text is incomplete, OCR is unclear, or the notice is absent, mark “Verification required”.
- Never publish a definitive eligibility verdict based only on a keyword match.

## Example display (format only; not a real vacancy)
**Original:** “किसी मान्यता प्राप्त विश्वविद्यालय से वाणिज्य में स्नातकोत्तर तथा संबंधित क्षेत्र में दो वर्ष का अनुभव।”
**English:** “A postgraduate degree in Commerce from a recognized university and two years of experience in the relevant field.”
**Normalized:** Master of Commerce (MCom) + 2 years' relevant experience.
**Rule:** Essential only if the source places this under the essential qualification section or explicitly says required.
**Evidence:** [Official notice URL] · [PDF page] · [section]

## Current status
This catalogue is an inferred normalization reference. It is not a complete archive of current official recruitment notifications. Notice-specific original excerpts and exact criteria must be populated from official PDFs/pages before being marked verified.
