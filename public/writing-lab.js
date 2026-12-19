/**
 * writing-lab.js
 * 
 * Comprehensive AI Writing Lab & Professional CA Communication Suite.
 * Supports Business Emails, Audit Memos, Formal Applications, and Management Letters
 * across 4 difficulty tiers with multi-dimensional diagnostic evaluation.
 */

import { callGeminiAPI, AiUnavailableError } from './api-handler.js';
import { recordTestCompletion } from './progress-engine.js';
import { escapeHtml, showConfirmModal } from './shared-utils.js';
import { updateHeaderGreetings, showToast } from './onboarding-modal.js';

// -------------------------------------------------------------
// 1. CONFIGURATION & CONSTANTS
// -------------------------------------------------------------
export const DIFFICULTY_CONFIG = {
  beginner: {
    name: 'Beginner (PRC / Foundation)',
    shortName: 'Beginner',
    minWords: 80,
    targetWords: 100,
    maxWords: 120,
    rangeLabel: '80 – 120 Words',
    badgeClass: 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]'
  },
  intermediate: {
    name: 'Intermediate (CAF Functional English)',
    shortName: 'Intermediate',
    minWords: 120,
    targetWords: 140,
    maxWords: 160,
    rangeLabel: '120 – 160 Words',
    badgeClass: 'bg-[#EDF1EE] text-[#167A68] border-[#DDE4DF]'
  },
  advanced: {
    name: 'Advanced (CAF-08 Audit & Assurance)',
    shortName: 'Advanced',
    minWords: 160,
    targetWords: 190,
    maxWords: 220,
    rangeLabel: '160 – 220 Words',
    badgeClass: 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
  },
  mastery: {
    name: 'Mastery (CFAP / C-Suite & Partner)',
    shortName: 'Mastery',
    minWords: 200,
    targetWords: 250,
    maxWords: 300,
    rangeLabel: '200 – 300 Words',
    badgeClass: 'bg-[#F5EFE2] text-[#8E692A] border-[#E3D1AE]'
  }
};

export const FORMAT_CONFIG = {
  email: {
    name: 'Formal Business Email',
    icon: '📧',
    headerTitle: 'Business Email Composer',
    labelTo: 'To (Email):',
    defaultTo: 'manager@example-firm.com',
    labelSecondary: 'Cc / Ref:',
    defaultSecondary: 'engagement.lead@example-firm.com',
    labelSubject: 'Subject:',
    defaultSubject: 'Audit Observation: Material Inventory Discrepancy at Raw Cotton Warehouse',
    placeholder: 'Dear Mr. Khan,\n\nI am writing to formally report an urgent matter regarding the physical inventory verification conducted on [Audit Date]...',
    boilerplate: 'Dear Mr. Khan,\n\nI am writing to formally bring to your attention [state key purpose/matter].\n\nDuring our recent audit procedures at [Client Name], our engagement team identified [describe factual finding/evidence with figures].\n\nConsequently, to ensure compliance with ISA standards, we recommend [state specific action required or next steps] by [specify date/time].\n\nPlease let me know if you would like to schedule a briefing call to discuss this further.\n\nSincerely,\n[Your Name]\nAudit Senior | ICAP Reg #[Number]'
  },
  memo: {
    name: 'Internal Audit & Advisory Memo',
    icon: '📑',
    headerTitle: 'Internal Audit Memo Composer',
    labelTo: 'To:',
    defaultTo: 'Engagement Partner & Audit Committee',
    labelSecondary: 'From / Ref:',
    defaultSecondary: 'Senior Audit Team | REF: AUD/REF/89',
    labelSubject: 'Topic / RE:',
    defaultSubject: 'MEMORANDUM: Internal Control Deficiencies in Cash Disbursement Authorization',
    placeholder: 'MEMORANDUM\n\nTO: Audit Engagement Partner\nFROM: Lead Audit Senior\nDATE: [Date]\nSUBJECT: Internal Control Deficiencies in Treasury Module\n\n1. EXECUTIVE SUMMARY\nThis memorandum outlines...',
    boilerplate: 'MEMORANDUM\n\nTO: Engagement Partner & Quality Review Committee\nFROM: Lead Audit Senior\nDATE: [Date]\nSUBJECT: Audit Finding - Deficiency in Internal Controls\n\n1. OBJECTIVE & BACKGROUND\nThis memorandum documents our evaluation of the internal control environment regarding [specific operational cycle] at [Client Name].\n\n2. AUDIT OBSERVATION & EVIDENCE\nOur sample testing revealed that [state concrete evidence, transaction amounts, and control lapses].\n\n3. RISK & FINANCIAL IMPACT\nIn the absence of supervisory sign-offs, there is an elevated risk of [state business risk/misstatement].\n\n4. PROPOSED AUDIT RECOMMENDATIONS\nWe recommend that management immediately implement [specific remediation step].'
  },
  application: {
    name: 'Formal Application & Petition',
    icon: '📜',
    headerTitle: 'Formal Application & Petition Composer',
    labelTo: 'To (Recipient):',
    defaultTo: 'The Partner In-Charge, Human Resources & Training',
    labelSecondary: 'Through / Ref:',
    defaultSecondary: 'Through: Engagement Manager | CRN #87492',
    labelSubject: 'Subject:',
    defaultSubject: 'Application for 14-Day Examination Study Leave - ICAP CAF Spring 2026',
    placeholder: 'To:\nThe Partner In-Charge (Training & Development)\nA.F. Ferguson & Co. / PwC Pakistan\n\nThrough Proper Channel: Engagement Senior\n\nSubject: Application for Study Leave for ICAP CAF Examination\n\nRespected Sir / Dear Mr. Ahmed,\n\nI am writing to formally request...',
    boilerplate: 'To:\nThe Partner In-Charge (Student Training & Affairs)\n[Firm Name], Chartered Accountants\nKarachi / Lahore Office\n\nThrough: Engagement Audit Manager\n\nSubject: Formal Application for Examination Study Leave - ICAP Spring 2026\n\nDear Mr. [Partner Last Name],\n\nI am writing to formally request [number] days of examination preparatory leave starting from [Start Date] to [End Date], in accordance with firm training regulations.\n\nI am scheduled to appear in [List Exam Modules, e.g., CAF-08 Audit and CAF-07 Financial Accounting] during the upcoming ICAP examination session.\n\nTo ensure seamless continuity, I have completed all assigned working papers for [Client Name] and handed over pending tasks to [Colleague Name].\n\nI would be grateful for your favorable consideration of this application.\n\nYours sincerely,\n[Your Name]\nTrainee Student | ICAP CRN #[12345]'
  },
  management_letter: {
    name: 'Management Letter / Exec Summary',
    icon: '📋',
    headerTitle: 'Executive Management Letter Composer',
    labelTo: 'Client Board:',
    defaultTo: 'Board of Directors & Chief Financial Officer, Apex Mills Ltd.',
    labelSecondary: 'Area / Risk:',
    defaultSecondary: 'Procurement & Fixed Assets | Risk Level: HIGH',
    labelSubject: 'ML Point:',
    defaultSubject: 'Management Letter Point: Unreconciled Sub-ledger Balances and Fixed Asset Physical Lapses',
    placeholder: 'OBSERVATION & MANAGEMENT LETTER POINT\n\n1. AUDIT FINDING & CRITERIA\nDuring our interim audit for the year ended June 30, 2026, we noted that the fixed asset register...',
    boilerplate: 'MANAGEMENT LETTER OBSERVATION\n\nAUDIT AREA: Revenue Recognition & Receivables Sub-ledger\nRISK CLASSIFICATION: High / Material Control Deficiency\n\n1. CRITERIA & AUDIT FINDING\nUnder IFRS 15, revenue must be recognized upon transfer of control. During our sample testing, we observed that [state finding with PKR value].\n\n2. ROOT CAUSE & FINANCIAL IMPLICATIONS\nThe absence of automated reconciliations creates a risk of premature revenue recognition and inventory misstatement.\n\n3. AUDIT RECOMMENDATION\nManagement should institute mandatory supervisory approval on all dispatch notes prior to sales invoice generation.\n\n4. MANAGEMENT RESPONSE\n[To be populated by client management].'
  }
};

// -------------------------------------------------------------
// 2. CURATED SCENARIOS BANK (Offline / Instant Fallback)
// -------------------------------------------------------------
export const CURATED_SCENARIOS = {
  email: {
    beginner: {
      context: "Client Document Inquiry (PRC Level)",
      task: "Write a 80-120 word formal email to the Accounts Officer at Sapphire Textiles, Mr. Usman, requesting the bank reconciliation statements and petty cash expense vouchers for September 2026 before Thursday.",
      vocab: ["bank reconciliation statements", "petty cash vouchers", "supporting schedules", "timely finalization"],
      benchmark: "Dear Mr. Usman,\n\nI am writing to formally request the bank reconciliation statements and petty cash expense vouchers for the month of September 2026.\n\nOur engagement team requires these supporting schedules to complete our interim audit procedures on cash balances. Kindly ensure that the signed reconciliations, along with relevant bank statements, are provided by Thursday at 3:00 PM.\n\nPlease let me know if you require any clarification regarding these documents.\n\nSincerely,\nAhmed Raza\nAudit Associate | ICAP Trainee",
      hints: [
        "State the exact documents requested in the opening sentence.",
        "Specify the exact deadline (Thursday, 3:00 PM).",
        "Maintain courteous formal closing with contact availability."
      ]
    },
    intermediate: {
      context: "Audit Discrepancy & Physical Verification (CAF Level)",
      task: "Write a 120-160 word formal email to your Senior Audit Manager, Mr. Taimoor Khan, explaining that the physical inventory count at ABC Textiles revealed an unrecorded shortage of PKR 4.5 million in raw cotton bales. Request immediate partner guidance on audit scope expansion.",
      vocab: ["physical inventory count", "unrecorded shortage", "material misstatement risk", "substantive testing", "scope expansion"],
      benchmark: "Dear Mr. Khan,\n\nI am writing to formally brief you regarding an urgent discrepancy identified during our year-end physical inventory verification at ABC Textiles Limited.\n\nDuring our substantive sample count of raw material warehouses on October 24, our team observed an unrecorded variance of 150 raw cotton bales, representing an estimated financial shortage of PKR 4.5 million. Management has thus far been unable to produce supporting gate passes or consumption reconciliations for this variance.\n\nIn light of the potential material misstatement risk, I recommend extending our sample size across finished goods and seeking partner guidance regarding management representations.\n\nPlease advise if we should convene a conference call with the client CFO this afternoon.\n\nSincerely,\nBilal Siddiqui\nAudit Senior | KPMG Taseer Hadi & Co.",
      hints: [
        "Clearly state the discrepancy with exact PKR amount.",
        "Explain the client's failure to provide gate passes/evidence.",
        "Propose substantive scope expansion and suggest next steps."
      ]
    },
    advanced: {
      context: "Audit Fee Revision & Scope Limitation (CAF-08 Level)",
      task: "Write a 160-220 word formal email to the Audit Committee Chairman of a listed client explaining that due to unexpected complex derivative instruments and delayed IFRS 9 schedules, additional audit procedures are required, necessitating an additional 80 man-hours and fee adjustment.",
      vocab: ["complex derivative instruments", "IFRS 9 expected credit losses", "unbudgeted audit hours", "engagement scope revision", "governance communication"],
      benchmark: "Dear Mr. Chairman,\n\nI am writing on behalf of the engagement team regarding the progress of our statutory audit for the financial year ended December 31, 2026.\n\nDuring our execution phase, our audit team encountered substantial delays in receiving audited valuations for the newly contracted foreign exchange derivative instruments, as well as complex supporting schedules for IFRS 9 Expected Credit Losses. Furthermore, significant revisions in underlying actuarial reports required our firm to deploy specialized valuation experts.\n\nConsequently, executing these indispensable substantive tests has required an additional 80 professional man-hours beyond our agreed engagement terms. To preserve audit quality and comply with International Standards on Auditing, we propose an engagement fee adjustment of PKR 450,000 to cover these specialized procedures.\n\nWe would appreciate the opportunity to present our detailed hours breakdown to the Audit Committee on Tuesday.\n\nSincerely,\nKamran Mir, FCA\nAudit Partner | BDO Ebrahim & Co.",
      hints: [
        "Acknowledge the statutory audit context with professional diplomacy.",
        "Highlight specific complex items (derivatives, IFRS 9, actuarial models).",
        "Politely justify the fee revision by referencing audit quality standards."
      ]
    },
    mastery: {
      context: "Whistleblower Fraud Suspicion & Partner Escalation (CFAP Level)",
      task: "Write a 200-300 word executive email to the Senior Engagement Partner detailing credible whistleblower allegations of revenue inflation through circular billing between related parties. Outline immediate forensic steps while preserving client confidentiality.",
      vocab: ["whistleblower allegation", "circular billing transactions", "related party disclosures", "IAS 24 non-compliance", "forensic data analytics", "preservation of evidence"],
      benchmark: "Dear Mr. Tariq,\n\nI am writing to bring an exceptionally confidential and sensitive matter to your immediate attention regarding our ongoing audit of Crescent Holdings Limited.\n\nThis morning, our engagement team received formal whistleblower documentation alleging deliberate revenue inflation through circular billing transactions involving two unlisted related entities (Pak Horizon Ltd and Apex Logistics). Preliminary analytics performed on the sales ledger for Q3 reveal reciprocal transactions totaling PKR 185 million, wherein payment receipts and dispatch notes were executed within 48-hour cycles with no underlying freight movement.\n\nThese findings suggest potential material non-compliance with IAS 24 (Related Party Disclosures) and indicative fraud risk under ISA 240. In light of the severity of this issue, I recommend the following immediate course of action:\n\n1. Secure complete ERP audit trails and banking logs for the entities under review prior to the closing meeting;\n2. Deploy our Forensic Technology team to perform substantive meta-data analysis on vendor invoicing;\n3. Convene an internal Partner consultation before communicating formal inquiries to the client's Board Audit Committee.\n\nPlease let me know your availability for an emergency briefing this morning at 10:30 AM.\n\nSincerely,\nZubair Hashmi, ACA\nAudit Director | Ernst & Young Ford Rhodes",
      hints: [
        "Maintain supreme confidentiality and authoritative tone.",
        "Reference ISA 240 (Fraud) and IAS 24 (Related Parties).",
        "Provide a crisp 3-point actionable forensic mitigation strategy."
      ]
    }
  },
  memo: {
    beginner: {
      context: "Internal Controls Reminder (PRC Level)",
      task: "Write a 80-120 word internal audit memo to junior team members outlining proper working paper documentation and file referencing for bank balance confirmations.",
      vocab: ["working paper documentation", "external bank confirmations", "standard cross-referencing"],
      benchmark: "MEMORANDUM\n\nTO: Audit Trainee Staff\nFROM: Lead Senior\nDATE: October 24, 2026\nSUBJECT: Standard Working Paper Referencing for Bank Confirmations\n\n1. PURPOSE\nThis memorandum serves as a reminder regarding firm documentation standards for bank balance confirmations.\n\n2. REQUIREMENTS\nAll trainees must ensure that incoming bank confirmation letters are scanned, cross-referenced to section B-12 of the electronic audit file, and reconciled against the client's general ledger.\n\n3. DEADLINE\nComplete all cash working papers by Friday evening without exception.\n\nRegards,\nAudit Senior",
      hints: ["Keep section headers crisp.", "Clearly specify electronic file referencing."]
    },
    intermediate: {
      context: "Internal Controls Deficiency Memo (CAF Level)",
      task: "Write a 120-160 word internal audit memo to the Audit Partner detailing significant deficiencies in the client's payroll authorization controls and recommend corrective actions.",
      vocab: ["segregation of duties", "unauthorized salary increments", "payroll master-file access", "compensating controls"],
      benchmark: "MEMORANDUM\n\nTO: Engagement Partner\nFROM: Audit Senior\nDATE: October 24, 2026\nSUBJECT: Control Deficiency - Payroll Master-File Access Controls\n\n1. AUDIT FINDING\nDuring our review of internal controls over payroll at Prime FMCG, we noted that the Assistant HR Manager has unmonitored editing access to employee bank account numbers and salary bands in the ERP.\n\n2. RISK IMPLICATIONS\nThis lack of segregation of duties exposes the organization to risk of fictitious employee payments and unauthorized salary increments without prior CFO sign-off.\n\n3. RECOMMENDATION\nWe recommend implementing dual-authorization workflows for all master-file modifications and configuring automated audit logs for executive review.\n\nSubmitted for review.",
      hints: ["Structure into Finding, Risk, and Recommendation.", "Use standard accounting control vocabulary."]
    },
    advanced: {
      context: "Going Concern Risk Assessment Memo (CAF-08 Level)",
      task: "Write a 160-220 word internal technical memo assessing significant going concern uncertainties for an aviation client suffering consecutive operational losses and debt covenant defaults under ISA 570.",
      vocab: ["ISA 570 Going Concern", "debt covenant breach", "liquidity deficit", "material uncertainty", "auditor's report modification"],
      benchmark: "MEMORANDUM\n\nTO: Technical & Ethics Committee\nFROM: Senior Audit Manager\nDATE: October 24, 2026\nSUBJECT: Technical Assessment - Going Concern Uncertainty (ISA 570) for AeroPak Ltd\n\n1. EXECUTIVE SUMMARY\nThis memorandum evaluates the operational and financial indicators threatening AeroPak Ltd's ability to continue as a going concern for the twelve-month period ending December 2027.\n\n2. KEY RISK INDICATORS\nOur review of management cash flow forecasts identified:\n• A net working capital deficit of PKR 1.2 billion and accumulated losses exceeding paid-up capital;\n• A formal covenant breach on the syndicated commercial loan with Habib Bank, triggering potential loan acceleration;\n• Management's turnaround plan relies heavily on unconfirmed government fuel subsidies.\n\n3. AUDIT CONCLUSION & REPORTING IMPACT\nUnder ISA 570, there exists a material uncertainty related to going concern. Unless management secures binding financial support agreements, we must include an Emphasis of Matter or Qualified Audit Opinion in our statutory audit report.\n\nSubmitted for partner consensus.",
      hints: ["Reference ISA 570 explicitly.", "List bulleted financial distress indicators.", "Conclude with specific audit report modification consequences."]
    },
    mastery: {
      context: "Materiality & Tax Contingency Evaluation (CFAP Level)",
      task: "Write a 200-300 word technical memo to the Firm's National Technical Partner regarding an FBR tax demand notice of PKR 850M for a major commercial bank, assessing IAS 37 provision vs. contingency disclosure requirements.",
      vocab: ["IAS 37 Provisions and Contingencies", "FBR show-cause notice", "probable outflow of economic benefits", "legal counsel assessment", "contingent liability disclosure"],
      benchmark: "MEMORANDUM\n\nTO: National Technical Director\nFROM: Lead Financial Services Partner\nDATE: October 24, 2026\nSUBJECT: Technical Consultation - IAS 37 Treatment of FBR Super Tax Demand (PKR 850M)\n\n1. MATTER UNDER CONSULTATION\nThe Federal Board of Revenue (FBR) issued a show-cause notice demanding PKR 850 million under Section 4C of the Income Tax Ordinance. Management of United Commercial Bank has refused to record a financial provision, asserting the demand is ultra vires and pending before the High Court.\n\n2. TECHNICAL CRITERIA (IAS 37)\nUnder IAS 37, a provision must be recognized when:\n• There is a present obligation resulting from a past event;\n• An outflow of economic resources is probable (>50%);\n• A reliable estimate can be made.\n\n3. LEGAL & AUDIT EVALUATION\nIndependent legal opinions obtained from external tax counsel classify the risk of unfavorable judgment as 'possible but not probable', citing precedent rulings in similar banking appeals. Consequently, recording an immediate provision is not strictly mandated; however, extensive disclosure of this contingent liability is mandatory under IFRS.\n\n4. PROPOSED AUDIT POSITION\nWe recommend requiring management to include a detailed note disclosing the nature of the litigation, estimated financial exposure, and uncertainties. We will reflect this matter as a Key Audit Matter (KAM) in our report.\n\nYour formal concurrence is requested.",
      hints: ["Detail IAS 37 criteria step-by-step.", "Integrate legal opinion weighting.", "Recommend Key Audit Matter (KAM) treatment."]
    }
  },
  application: {
    beginner: {
      context: "Module Exemption & Registration Request (PRC Level)",
      task: "Write a 80-120 word formal application to the ICAP Examination Department requesting verification of exemption for PRC-01 and registration for the upcoming exam session.",
      vocab: ["formal exemption verification", "examination registration", "student registration number"],
      benchmark: "To:\nThe Director of Examinations\nThe Institute of Chartered Accountants of Pakistan (ICAP)\nClifton, Karachi\n\nSubject: Request for PRC Exemption Verification and Exam Registration\n\nRespected Sir,\n\nI am writing to formally request the verification of my exemption status for PRC-01 (Business Writing and Comprehension) based on my previous academic credentials.\n\nMy ICAP student registration number is CRN-908234. I have submitted all verified transcripts and the requisite fee challan. Kindly update my student portal record so that I may complete my exam registration for the upcoming session.\n\nThank you for your assistance.\n\nYours obediently,\nZeeshan Haider\nStudent CRN-908234",
      hints: ["State student registration number prominently.", "Be clear, concise, and courteous."]
    },
    intermediate: {
      context: "Examination Study Leave Application (CAF Level)",
      task: "Write a 120-160 word formal application to the Training Partner at your CA firm requesting 21 days of paid study leave to prepare for the ICAP CAF examination, explaining your work handover plan.",
      vocab: ["statutory study leave", "working paper handover", "examination schedule", "firm training policy"],
      benchmark: "To:\nThe Partner In-Charge (Human Resources & Training)\nA.F. Ferguson & Co., Chartered Accountants\nState Life Building, Karachi\n\nThrough: Engagement Audit Manager\n\nSubject: Application for 21-Day Examination Study Leave (ICAP CAF Spring 2026)\n\nDear Sir,\n\nI am writing to formally request 21 days of study leave from November 10 to November 30, 2026, in accordance with the firm's student training policy.\n\nI am registered to appear in three CAF papers during the forthcoming ICAP examination session. To prevent any disruption to client deliverables, I have finalized all pending audit sections for National Foods Limited and transferred custody of working papers to Mr. Saad Farooq.\n\nI would be extremely grateful if you could approve my leave application.\n\nYours faithfully,\nMohammad Hamza\nAudit Trainee | ICAP CRN #784920",
      hints: ["Include exact leave dates.", "Detail working paper handover clearly.", "Follow standard corporate address structure."]
    },
    advanced: {
      context: "Articleship Transfer Petition (CAF-08 / Articleship Level)",
      task: "Write a 160-220 word formal petition to the Secretary of the Training & Examination Committee at ICAP requesting approval of an articleship contract transfer due to family relocation from Karachi to Lahore under ICAP Directive 10.",
      vocab: ["Directive 10 training regulations", "inter-firm transfer approval", "mutual consent NOC", "family relocation justification", "continuity of training contract"],
      benchmark: "To:\nThe Secretary, Training and Examination Committee\nThe Institute of Chartered Accountants of Pakistan (ICAP)\nChartered Accountants Avenue, Clifton, Karachi\n\nSubject: Petition for Transfer of Training Contract under ICAP Directive 10\n\nRespected Sir,\n\nI am writing to formally petition the Training Committee for approval to transfer my three-year training contract from M/s KPMG Taseer Hadi & Co. (Karachi office) to their Lahore branch, pursuant to the provisions of ICAP Directive 10.\n\nDue to the recent transfer of my father's public service posting and the subsequent relocation of my immediate family to Lahore, commuting from Karachi has become unsustainable. Both the Principal Partner at KPMG Karachi and the prospective Partner at KPMG Lahore have reviewed my circumstance and granted formal No Objection Certificates (NOCs), which are appended herewith.\n\nI have completed 18 months of disciplined articleship service with zero disciplinary infractions. Approving this transfer will enable me to maintain uninterrupted professional training while supporting my family.\n\nI humbly request the committee to accord formal approval.\n\nYours faithfully,\nUsman Qureshi\nRegistered Trainee | ICAP CRN #652190",
      hints: ["Reference ICAP Directive 10.", "Mention mutual NOCs from both offices.", "Maintain respectful, highly formal petition register."]
    },
    mastery: {
      context: "Post-Qualification Fellowship & Experience Assessment (CFAP Level)",
      task: "Write a 200-300 word executive petition to the ICAP Council requesting formal evaluation of ten years of overseas corporate financial advisory experience for admission to FCA (Fellow Chartered Accountant) status.",
      vocab: ["Fellow Chartered Accountant (FCA) admission", "post-qualification professional experience", "statutory CPD compliance", "corporate leadership verified dossier"],
      benchmark: "To:\nThe President and Council Members\nThe Institute of Chartered Accountants of Pakistan (ICAP)\nHead Office, Karachi\n\nSubject: Application for Admission as Fellow Member (FCA) under Section 10 of Chartered Accountants Ordinance\n\nRespected President and Honorable Council Members,\n\nI am writing to formally submit my candidature for admission to Fellowship of the Institute (FCA), having satisfied all statutory prerequisites stipulated under the Chartered Accountants Ordinance, 1961 and ICAP Bye-Laws.\n\nSince attaining Associate Membership (ACA #5420) in March 2016, I have completed over ten years of continuous, high-level financial advisory and chief financial leadership roles across Pakistan and the Middle East. For the past six years, I have served as Chief Financial Officer at Gulf Petrochemicals Ltd, leading cross-border mergers, capital restructurings, and enterprise risk governance.\n\nEnclosed with this petition are:\n1. Detailed employer verification certificates validating ten years of post-qualification executive experience;\n2. Certified transcripts confirming full compliance with mandatory Continuous Professional Development (CPD) credit hours;\n3. Recommendation letters from two standing FCA members in good standing.\n\nI reaffirm my lifelong commitment to upholding the ethical ideals, technical rigor, and prestige of our esteemed Institute.\n\nI respectfully request the Council to grant favorable consideration to my admission as a Fellow Member.\n\nYours sincerely,\nTariq Mehmood, ACA\nICAP Membership #5420",
      hints: ["Formal salutation to ICAP Council.", "Bullet key supporting documentation items.", "Reinforce ethical and professional alignment."]
    }
  },
  management_letter: {
    beginner: {
      context: "Petty Cash Voucher Discrepancy (PRC Level)",
      task: "Write a 80-120 word management letter point regarding missing supervisor signatures on petty cash disbursement vouchers under PKR 10,000.",
      vocab: ["petty cash disbursement", "unauthorized vouchers", "dual authorization", "internal control recommendation"],
      benchmark: "MANAGEMENT LETTER OBSERVATION\n\nAREA: Petty Cash Controls | RISK: Low to Medium\n\n1. AUDIT FINDING\nDuring our review of petty cash vouchers for the third quarter, we noted that 18 out of 50 sampled vouchers lacked the mandatory signature of the Finance Manager.\n\n2. RISK IMPLICATION\nUnapproved petty cash expenses increase the risk of minor misappropriations and unrecorded office expenses.\n\n3. RECOMMENDATION\nManagement should mandate that no cash is disbursed without prior written approval from the designated department head.\n\nAudit Team Review",
      hints: ["List finding, risk, and recommendation clearly."]
    },
    intermediate: {
      context: "Fixed Asset Tagging & Verification Deficiencies (CAF Level)",
      task: "Write a 120-160 word management letter point highlighting the lack of physical asset tagging and absence of annual fixed asset physical verification at a manufacturing plant.",
      vocab: ["fixed asset register reconciliation", "physical barcode tagging", "unrecorded impairment", "internal control weakness"],
      benchmark: "MANAGEMENT LETTER POINT\n\nAREA: Fixed Asset Management & Safeguarding\nRISK CLASSIFICATION: Medium\n\n1. AUDIT OBSERVATION\nDuring our physical verification of plant and machinery at the Sheikhupura factory, we observed that newly acquired packaging equipment valued at PKR 28 million was neither barcoded nor updated in the central Fixed Asset Register (FAR).\n\n2. FINANCIAL & OPERATIONAL RISK\nThe absence of periodic physical reconciliation creates a substantial risk of unrecorded asset disposals, theft, or inaccurate depreciation computations.\n\n3. AUDIT RECOMMENDATIONS\n• Implement immediate barcode tagging on all capital additions exceeding PKR 50,000;\n• Perform semi-annual physical asset counts reconciled directly with general ledger balances.\n\nSubmitted by Audit Engagement Team.",
      hints: ["Quantify asset value (PKR 28M).", "Provide clear bulleted corrective actions."]
    },
    advanced: {
      context: "IT General Controls (ITGC) System Access Lapse (CAF-08 Level)",
      task: "Write a 160-220 word executive management letter point detailing critical ITGC weaknesses where terminated employees retained active ERP login credentials for up to 45 days after resignation.",
      vocab: ["IT General Controls (ITGC)", "terminated user de-provisioning", "unauthorized ERP modifications", "privileged user access reviews", "segregation of duties"],
      benchmark: "MANAGEMENT LETTER POINT\n\nAREA: IT General Controls (ITGC) - User Access Management\nRISK CLASSIFICATION: High / Significant Internal Control Deficiency\n\n1. AUDIT FINDING\nDuring our testing of logical access controls in the SAP S/4HANA environment, our audit team identified that user accounts for 12 former employees (including two senior accountants) remained active on the system for up to 45 days following their formal resignation.\n\n2. RISK & BUSINESS IMPACT\nFailure to promptly deactivate departed personnel creates an acute vulnerability to unauthorized data extraction, retroactive journal modifications, and circumvention of internal delegation of authority limits.\n\n3. RECOMMENDATIONS & ACTION PLAN\n• Establish an automated HR-to-IT notification interface ensuring immediate account termination upon final HR clearance;\n• Conduct quarterly privileged access recertification signed off by the Chief Information Officer;\n• Audit all system transactions executed by the 12 accounts post-resignation to confirm zero malicious activity.\n\nManagement Letter Schedule B",
      hints: ["Mention specific ERP (SAP S/4HANA).", "Quantify days and user roles.", "Provide a 3-step technical remediation plan."]
    },
    mastery: {
      context: "Revenue Cut-off & Unearned Income Misstatement (CFAP Level)",
      task: "Write a 200-300 word executive management letter point addressed to the Board Audit Committee of a telecommunications giant detailing systematic revenue recognition cut-off errors in multi-year service contracts under IFRS 15.",
      vocab: ["IFRS 15 Revenue from Contracts with Customers", "performance obligations satisfaction", "unearned subscription revenue", "cut-off misstatement", "contract liability reconciliation"],
      benchmark: "MANAGEMENT LETTER OBSERVATION & GOVERNANCE REPORT\n\nAREA: Revenue Cut-off & Contract Liabilities (IFRS 15)\nRISK RATING: Critical / Material Weakness in Financial Reporting\n\n1. CRITERIA & DETAILED AUDIT FINDINGS\nUnder IFRS 15, revenue for annual enterprise broadband subscriptions must be recognized over time as performance obligations are satisfied. During our substantive cut-off procedures for the year ended December 31, 2026, we identified that advance billings totaling PKR 340 million were recognized as immediate revenue upon invoicing rather than deferred as Contract Liabilities.\n\n2. ROOT CAUSE & FINANCIAL STATEMENT IMPACT\nThis systemic defect stemmed from misconfigured revenue recognition logic in the newly deployed billing module. Consequently, Current Year Revenue was overstated by PKR 125 million, while Current Liabilities were correspondingly understated.\n\n3. AUDIT RECOMMENDATIONS & INTERNAL CONTROLS\n• Reconfigure the billing engine to automate daily amortization of subscription fees across contract terms;\n• Institute mandatory monthly reconciliation between the billing sub-ledger and GL Account #2100 (Unearned Revenue);\n• Post the proposed audit adjustment schedule (Schedule A-4) to ensure financial statements present a true and fair view.\n\n4. GOVERNANCE NOTE\nThis matter will be highlighted in our Key Audit Matters (KAM) report to the Board.\n\nPwC Audit Engagement Directorate",
      hints: ["Reference IFRS 15 criteria precisely.", "Highlight root cause in billing software.", "Provide accounting adjustment recommendations."]
    }
  }
};

// -------------------------------------------------------------
// 3. TEMPLATE LIBRARY DATA (12 Standard Exemplars)
// -------------------------------------------------------------
export const TEMPLATES_LIBRARY = [
  {
    id: 'email_discrepancy',
    format: 'email',
    title: 'Audit Discrepancy & Scope Expansion Email',
    difficulty: 'intermediate',
    difficultyLabel: 'Intermediate (CAF)',
    description: 'Formal notification to Audit Manager concerning unrecorded physical warehouse inventory shortage.',
    preview: 'I am writing to formally report an urgent discrepancy identified during physical inventory verification...'
  },
  {
    id: 'email_fee_revision',
    format: 'email',
    title: 'Audit Fee & Extra Man-Hours Negotiation',
    difficulty: 'advanced',
    difficultyLabel: 'Advanced (CAF-08)',
    description: 'Diplomatic client email justifying fee revision due to complex derivative schedules under IFRS 9.',
    preview: 'Due to complex foreign exchange derivative instruments and extensive IFRS 9 testing, an additional 80 man-hours...'
  },
  {
    id: 'email_doc_request',
    format: 'email',
    title: 'Statutory Documentation Request Email',
    difficulty: 'beginner',
    difficultyLabel: 'Beginner (PRC)',
    description: 'Polite client request for outstanding bank reconciliation statements and petty cash schedules.',
    preview: 'I am writing to formally request the bank reconciliation statements and petty cash vouchers for September 2026...'
  },
  {
    id: 'email_whistleblower',
    format: 'email',
    title: 'Whistleblower Escalation & Forensic Memo',
    difficulty: 'mastery',
    difficultyLabel: 'Mastery (CFAP)',
    description: 'High-stakes partner briefing regarding circular billing and revenue inflation under ISA 240.',
    preview: 'I am writing to bring an exceptionally confidential matter regarding credible whistleblower allegations...'
  },
  {
    id: 'memo_control_deficiency',
    format: 'memo',
    title: 'Payroll Authorization & IT Access Memo',
    difficulty: 'intermediate',
    difficultyLabel: 'Intermediate (CAF)',
    description: 'Internal audit memo detailing lack of segregation of duties in HR ERP master-file access.',
    preview: 'MEMORANDUM: This memo documents our review of internal control deficiencies in the payroll master-file...'
  },
  {
    id: 'memo_going_concern',
    format: 'memo',
    title: 'Going Concern Assessment (ISA 570) Memo',
    difficulty: 'advanced',
    difficultyLabel: 'Advanced (CAF-08)',
    description: 'Technical evaluation of severe working capital deficit and loan covenant defaults.',
    preview: 'MEMORANDUM: This technical memo evaluates the operational and financial indicators threatening going concern...'
  },
  {
    id: 'memo_ias37_tax',
    format: 'memo',
    title: 'IAS 37 Tax Contingency Consultation Memo',
    difficulty: 'mastery',
    difficultyLabel: 'Mastery (CFAP)',
    description: 'Technical memo analyzing FBR show-cause tax demand of PKR 850M vs. High Court appeal.',
    preview: 'MEMORANDUM: Technical evaluation of whether a PKR 850M FBR tax demand warrants immediate provision or disclosure...'
  },
  {
    id: 'app_study_leave',
    format: 'application',
    title: 'Examination Study Leave Application',
    difficulty: 'intermediate',
    difficultyLabel: 'Intermediate (CAF)',
    description: 'Formal trainee application for 21-day paid study leave with comprehensive work handover plan.',
    preview: 'I am writing to formally request 21 days of examination study leave for the upcoming ICAP CAF Spring session...'
  },
  {
    id: 'app_articleship_transfer',
    format: 'application',
    title: 'Articleship Contract Transfer Petition',
    difficulty: 'advanced',
    difficultyLabel: 'Advanced (CAF-08)',
    description: 'Formal petition to ICAP Committee under Directive 10 for city transfer with mutual NOCs.',
    preview: 'I am writing to formally petition the ICAP Training Committee for approval to transfer my training contract...'
  },
  {
    id: 'app_fca_fellowship',
    format: 'application',
    title: 'FCA Fellow Membership Admission Petition',
    difficulty: 'mastery',
    difficultyLabel: 'Mastery (CFAP)',
    description: 'Executive petition to ICAP Council detailing 10 years of post-qualification CFO experience.',
    preview: 'I am writing to formally submit my application for admission to Fellowship (FCA) under Section 10...'
  },
  {
    id: 'letter_asset_tagging',
    format: 'management_letter',
    title: 'Fixed Asset Tagging & FAR Verification ML',
    difficulty: 'intermediate',
    difficultyLabel: 'Intermediate (CAF)',
    description: 'Management letter point addressing unrecorded packaging machinery and lack of asset counts.',
    preview: 'MANAGEMENT LETTER POINT: Newly acquired packaging equipment valued at PKR 28M was neither tagged nor recorded...'
  },
  {
    id: 'letter_ifrs15_revenue',
    format: 'management_letter',
    title: 'IFRS 15 Revenue Cut-off & Deferred Billing ML',
    difficulty: 'mastery',
    difficultyLabel: 'Mastery (CFAP)',
    description: 'Executive management letter point on premature revenue recognition and unearned liability lapses.',
    preview: 'MANAGEMENT LETTER POINT: Advance billings totaling PKR 340M were recognized as immediate revenue contrary to IFRS 15...'
  }
];

// -------------------------------------------------------------
// 4. TRANSITIONAL CONNECTORS REPOSITORY
// -------------------------------------------------------------
export const CONNECTORS_LIST = [
  { group: 'Addition & Elaboration', items: ['Furthermore,', 'Moreover,', 'In addition to this,', 'Additionally,', 'Equally important,'] },
  { group: 'Contrast & Concession', items: ['Notwithstanding the above,', 'However,', 'Conversely,', 'In contrast,', 'While management maintained that,'] },
  { group: 'Cause & Consequence', items: ['Consequently,', 'Accordingly,', 'As a result of this lapse,', 'Therefore,', 'In light of this finding,'] },
  { group: 'Audit Conclusion & Advice', items: ['In summary,', 'We therefore recommend that,', 'To mitigate this risk,', 'Pursuant to ISA standards,', 'For governance purposes,'] }
];

// -------------------------------------------------------------
// 5. APPLICATION STATE
// -------------------------------------------------------------
const WRITING_LAB_DRAFT_KEY = 'engi_writing_lab_draft_v1';
let currentFormat = 'email';
let currentDifficulty = 'intermediate';
let activeScenarioData = null;
let lastAnalyzedDraft = '';
let draftStartTime = null;
let isRestoringDraft = false;

function saveLabDraft() {
  if (isRestoringDraft || typeof localStorage === 'undefined' || !writingArea) return;
  try {
    const bodyText = (writingArea.innerText || '').replace(/\u00a0/g, ' ');
    const payload = {
      format: currentFormat,
      difficulty: currentDifficulty,
      recipient: inputRecipientTo ? inputRecipientTo.value : '',
      secondary: inputSecondaryField ? inputSecondaryField.value : '',
      subject: inputSubject ? inputSubject.value : '',
      bodyText,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem(WRITING_LAB_DRAFT_KEY, JSON.stringify(payload));
  } catch {
    // ignore storage quota errors cleanly
  }
}

function clearLabDraft() {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.removeItem(WRITING_LAB_DRAFT_KEY);
  } catch {
    // ignore
  }
}

function restoreLabDraft() {
  if (typeof localStorage === 'undefined' || !writingArea) return;
  try {
    const raw = localStorage.getItem(WRITING_LAB_DRAFT_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (!saved || typeof saved !== 'object') return;
    isRestoringDraft = true;
    if (saved.format && FORMAT_CONFIG[saved.format]) {
      setFormat(saved.format, { preserveInputs: true });
    }
    if (saved.difficulty && DIFFICULTY_CONFIG[saved.difficulty]) {
      setDifficulty(saved.difficulty);
    }
    if (inputRecipientTo && typeof saved.recipient === 'string' && saved.recipient.trim()) {
      inputRecipientTo.value = saved.recipient;
    }
    if (inputSecondaryField && typeof saved.secondary === 'string' && saved.secondary.trim()) {
      inputSecondaryField.value = saved.secondary;
    }
    if (inputSubject && typeof saved.subject === 'string' && saved.subject.trim()) {
      inputSubject.value = saved.subject;
    }
    if (typeof saved.bodyText === 'string' && saved.bodyText.trim()) {
      writingArea.innerText = saved.bodyText;
    }
    isRestoringDraft = false;
    writingArea.dispatchEvent(new Event('input'));
  } catch {
    isRestoringDraft = false;
  }
}

// -------------------------------------------------------------
// 6. DOM ELEMENTS
// -------------------------------------------------------------
const formatPills = document.querySelectorAll('.format-pill');
const difficultyPills = document.querySelectorAll('.difficulty-pill');
const labModeTabs = document.querySelectorAll('.lab-tab');

const viewWorkspace = document.getElementById('viewWorkspace');
const viewMasterclass = document.getElementById('viewMasterclass');
const viewTemplates = document.getElementById('viewTemplates');

const generateScenarioBtn = document.getElementById('generateScenarioBtn');
const generateBtnText = document.getElementById('generateBtnText');
const loadBoilerplateBtn = document.getElementById('loadBoilerplateBtn');
const aiCoachHintsBtn = document.getElementById('aiCoachHintsBtn');
const viewBenchmarkBtn = document.getElementById('viewBenchmarkBtn');

const scenarioFormatBadge = document.getElementById('scenarioFormatBadge');
const scenarioDifficultyBadge = document.getElementById('scenarioDifficultyBadge');
const targetWordRange = document.getElementById('targetWordRange');
const scenarioTaskText = document.getElementById('scenarioTaskText');
const scenarioVocabSection = document.getElementById('scenarioVocabSection');

const aiCoachBox = document.getElementById('aiCoachBox');
const aiCoachContent = document.getElementById('aiCoachContent');
const closeAiCoachBtn = document.getElementById('closeAiCoachBtn');

const benchmarkSolutionBox = document.getElementById('benchmarkSolutionBox');
const benchmarkContent = document.getElementById('benchmarkContent');
const closeBenchmarkBtn = document.getElementById('closeBenchmarkBtn');

const workspaceHeaderIcon = document.getElementById('workspaceHeaderIcon');
const workspaceHeaderLabel = document.getElementById('workspaceHeaderLabel');
const fieldLabelTo = document.getElementById('fieldLabelTo');
const inputRecipientTo = document.getElementById('inputRecipientTo');
const fieldLabelSecondary = document.getElementById('fieldLabelSecondary');
const inputSecondaryField = document.getElementById('inputSecondaryField');
const fieldLabelSubject = document.getElementById('fieldLabelSubject');
const inputSubject = document.getElementById('inputSubject');
const writingArea = document.getElementById('writingArea');

const wordCountEl = document.getElementById('wordCount');
const charCountEl = document.getElementById('charCount');
const wordWarningEl = document.getElementById('wordWarning');
const analyzeBtn = document.getElementById('analyzeBtn');

const feedbackDashboard = document.getElementById('feedbackDashboard');
const scoreCircle = document.getElementById('scoreCircle');
const scoreValue = document.getElementById('scoreValue');
const bandRating = document.getElementById('bandRating');
const cefrBandBadge = document.getElementById('cefrBandBadge');

const scoreTaskAchieve = document.getElementById('scoreTaskAchieve');
const barTaskAchieve = document.getElementById('barTaskAchieve');
const descTaskAchieve = document.getElementById('descTaskAchieve');

const scoreToneRegister = document.getElementById('scoreToneRegister');
const barToneRegister = document.getElementById('barToneRegister');
const descToneRegister = document.getElementById('descToneRegister');

const scoreLexical = document.getElementById('scoreLexical');
const barLexical = document.getElementById('barLexical');
const descLexical = document.getElementById('descLexical');

const scoreGrammar = document.getElementById('scoreGrammar');
const barGrammar = document.getElementById('barGrammar');
const descGrammar = document.getElementById('descGrammar');

const subjectFeedbackText = document.getElementById('subjectFeedbackText');
const executivePolishBox = document.getElementById('executivePolishBox');
const copyPolishBtn = document.getElementById('copyPolishBtn');
const heatmapBody = document.getElementById('heatmapBody');
const examinerActionPlanList = document.getElementById('examinerActionPlanList');

const insertSignpostBtn = document.getElementById('insertSignpostBtn');
const clearWorkspaceBtn = document.getElementById('clearWorkspaceBtn');
const connectorModal = document.getElementById('connectorModal');
const closeConnectorModalBtn = document.getElementById('closeConnectorModalBtn');
const connectorListContainer = document.getElementById('connectorListContainer');

const templatesGridContainer = document.getElementById('templatesGridContainer');
const templateFilterTabs = document.getElementById('templateFilterTabs');

// -------------------------------------------------------------
// 7. FORMAT & DIFFICULTY CONTROLLER
// -------------------------------------------------------------
function setFormat(formatKey, options = {}) {
  if (!FORMAT_CONFIG[formatKey]) return;
  currentFormat = formatKey;

  // Update format pills UI
  formatPills.forEach(pill => {
    const isTarget = pill.getAttribute('data-format') === formatKey;
    pill.classList.toggle('active', isTarget);
    pill.classList.toggle('border-[#167A68]', isTarget);
    pill.classList.toggle('bg-[#EDF1EE]', isTarget);
    pill.classList.toggle('text-[#105B50]', isTarget);
    pill.classList.toggle('border-[#DDE4DF]', !isTarget);
    pill.classList.toggle('bg-white', !isTarget);
    pill.classList.toggle('text-[#172B3A]', !isTarget);
  });

  const cfg = FORMAT_CONFIG[formatKey];
  workspaceHeaderIcon.textContent = cfg.icon;
  workspaceHeaderLabel.textContent = cfg.headerTitle;
  fieldLabelTo.textContent = cfg.labelTo;
  fieldLabelSecondary.textContent = cfg.labelSecondary;
  fieldLabelSubject.textContent = cfg.labelSubject;
  if (!options.preserveInputs) {
    inputRecipientTo.value = cfg.defaultTo;
    inputSecondaryField.value = cfg.defaultSecondary;
    inputSubject.value = cfg.defaultSubject;
  }
  writingArea.setAttribute('data-placeholder', cfg.placeholder);

  // Update Badges
  scenarioFormatBadge.textContent = cfg.name;

  // Reload scenario for this format & difficulty
  loadScenario(currentFormat, currentDifficulty);
  saveLabDraft();
}

function setDifficulty(diffKey) {
  if (!DIFFICULTY_CONFIG[diffKey]) return;
  currentDifficulty = diffKey;

  difficultyPills.forEach(pill => {
    const isTarget = pill.getAttribute('data-difficulty') === diffKey;
    pill.classList.toggle('active', isTarget);
    pill.classList.toggle('border-[#167A68]', isTarget);
    pill.classList.toggle('bg-[#EDF1EE]', isTarget);
    pill.classList.toggle('text-[#105B50]', isTarget);
    pill.classList.toggle('border-[#DDE4DF]', !isTarget);
    pill.classList.toggle('bg-white', !isTarget);
    pill.classList.toggle('text-[#172B3A]', !isTarget);
  });

  const diffCfg = DIFFICULTY_CONFIG[diffKey];
  scenarioDifficultyBadge.textContent = diffCfg.name;
  targetWordRange.textContent = diffCfg.rangeLabel;

  // Trigger input re-check for length warning
  if (!isRestoringDraft) {
    writingArea.dispatchEvent(new Event('input'));
  }

  // Reload scenario
  loadScenario(currentFormat, currentDifficulty);
  saveLabDraft();
}

// -------------------------------------------------------------
// 8. SCENARIO MANAGEMENT & AI GENERATOR
// -------------------------------------------------------------
function loadScenario(formatKey, diffKey) {
  const fallbackList = CURATED_SCENARIOS[formatKey]?.[diffKey] || CURATED_SCENARIOS.email.intermediate;
  activeScenarioData = fallbackList;
  const hasDraftText = writingArea && (writingArea.innerText || '').trim().length > 0;
  if (!hasDraftText) draftStartTime = null;

  scenarioTaskText.textContent = fallbackList.task;

  // Render suggested vocabulary chips safely
  if (fallbackList.vocab && fallbackList.vocab.length > 0) {
    scenarioVocabSection.innerHTML = `
      <span class="font-bold text-[#64727D]">Recommended Accounting Register:</span>
      ${fallbackList.vocab.map(v => `<span class="px-2.5 py-1 bg-white border border-[#DDE4DF] text-[#172B3A] rounded-md font-mono text-[11px]">${escapeHtml(v)}</span>`).join('')}
    `;
    scenarioVocabSection.classList.remove('hidden');
  } else {
    scenarioVocabSection.classList.add('hidden');
  }

  // Update AI Hints & Benchmark content safely
  if (fallbackList.hints) {
    aiCoachContent.innerHTML = fallbackList.hints.map((h, i) => `<p><strong>Step ${i + 1}:</strong> ${escapeHtml(h)}</p>`).join('');
  }
  benchmarkContent.textContent = fallbackList.benchmark || 'Benchmark answer unavailable.';

  aiCoachBox.classList.add('hidden');
  benchmarkSolutionBox.classList.add('hidden');
}

async function generateDynamicScenario() {
  generateScenarioBtn.disabled = true;
  generateBtnText.textContent = 'Generating...';

  const formatName = FORMAT_CONFIG[currentFormat].name;
  const diffName = DIFFICULTY_CONFIG[currentDifficulty].name;
  const wordLimit = DIFFICULTY_CONFIG[currentDifficulty].rangeLabel;

  const sysPrompt = `You are a Senior ICAP (Institute of Chartered Accountants of Pakistan) Business English Examiner and Big-4 Audit Partner.
Generate a realistic corporate, audit, taxation, or CA training scenario tailored strictly to:
- Document Format: ${formatName}
- Target Difficulty: ${diffName}
- Length Target: ${wordLimit}

Return strictly JSON in this schema:
{
  "context": "Short scenario title/context",
  "task": "Specific prompt instruction with names, figures, and constraints",
  "vocab": ["3-5 technical accounting/audit keywords to use"],
  "hints": ["Step 1 structure tip", "Step 2 evidence tip", "Step 3 conclusion tip"],
  "benchmark": "A complete, model response fitting the word count"
}`;

  const userPrompt = `Generate a fresh, unique ${formatName} scenario at ${diffName} level (${Date.now()}).`;

  const fallback = CURATED_SCENARIOS[currentFormat]?.[currentDifficulty] || CURATED_SCENARIOS.email.intermediate;

  try {
    const res = await callGeminiAPI(sysPrompt, userPrompt, null, { temperature: 0.7 });
    if (res && res.task) {
      activeScenarioData = res;
      const hasDraftText = writingArea && (writingArea.innerText || '').trim().length > 0;
      if (!hasDraftText) draftStartTime = null;
      scenarioTaskText.textContent = res.task;

      if (Array.isArray(res.vocab) && res.vocab.length > 0) {
        scenarioVocabSection.innerHTML = `
          <span class="font-bold text-[#64727D]">Recommended Accounting Register:</span>
          ${res.vocab.map(v => `<span class="px-2.5 py-1 bg-white border border-[#DDE4DF] text-[#172B3A] rounded-md font-mono text-[11px]">${escapeHtml(v)}</span>`).join('')}
        `;
        scenarioVocabSection.classList.remove('hidden');
      }

      if (Array.isArray(res.hints)) {
        aiCoachContent.innerHTML = res.hints.map((h, i) => `<p><strong>Step ${i + 1}:</strong> ${escapeHtml(h)}</p>`).join('');
      }

      benchmarkContent.textContent = res.benchmark || fallback.benchmark;
      showToast("Generated new AI scenario.", "success");
    } else {
      loadScenario(currentFormat, currentDifficulty);
      showToast("Loaded curated offline scenario.", "info");
    }
  } catch (err) {
    console.warn("Using curated fallback scenario:", err);
    loadScenario(currentFormat, currentDifficulty);
    showToast("AI scenario generator unavailable — loaded curated offline scenario.", "info");
  } finally {
    generateScenarioBtn.disabled = false;
    generateBtnText.textContent = 'Generate Scenario';
  }
}

// -------------------------------------------------------------
// 9. LIVE WORKSPACE WORD & CHARACTER COUNTER
// -------------------------------------------------------------
function handleWritingInput() {
  const text = (writingArea.innerText || '').replace(/\u00a0/g, ' ');
  charCountEl.textContent = text.length;

  const words = text.trim().split(/\s+/).filter(w => w.length > 0);
  const count = words.length;
  wordCountEl.textContent = count;

  const diffCfg = DIFFICULTY_CONFIG[currentDifficulty];

  if (count === 0) {
    wordWarningEl.classList.add('hidden');
    analyzeBtn.disabled = true;
    draftStartTime = null;
  } else {
    if (!draftStartTime && !isRestoringDraft) {
      draftStartTime = Date.now();
    }
    wordWarningEl.classList.remove('hidden');
    analyzeBtn.disabled = false;

    wordWarningEl.className = 'px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider transition-colors border';

    if (count < diffCfg.minWords) {
      wordWarningEl.textContent = `Too Short (Min ${diffCfg.minWords})`;
      wordWarningEl.classList.add('bg-[#FEF3C7]', 'text-[#B45309]', 'border-[#FDE68A]');
    } else if (count > diffCfg.maxWords) {
      wordWarningEl.textContent = `Too Long (Max ${diffCfg.maxWords})`;
      wordWarningEl.classList.add('bg-[#FEE2E2]', 'text-[#B91C1C]', 'border-[#FECACA]');
    } else {
      wordWarningEl.textContent = `Target Met (${diffCfg.rangeLabel})`;
      wordWarningEl.classList.add('bg-[#DCFCE7]', 'text-[#15803D]', 'border-[#BBF7D0]');
    }
  }

  saveLabDraft();
}

// -------------------------------------------------------------
// 10. ENHANCED AI DIAGNOSTIC EVALUATION
// -------------------------------------------------------------
async function analyzeDraftWithAI() {
  const text = (writingArea.innerText || '').trim();
  const subjectLine = inputSubject.value.trim();
  const recipient = inputRecipientTo.value.trim();
  const secondary = inputSecondaryField.value.trim();
  const diffCfg = DIFFICULTY_CONFIG[currentDifficulty];
  const formatCfg = FORMAT_CONFIG[currentFormat];

  if (!text && !subjectLine) {
    showToast("Please enter a subject line and body text to analyze.", "warning");
    return;
  }

  analyzeBtn.disabled = true;
  const originalBtnContent = analyzeBtn.innerHTML;
  analyzeBtn.innerHTML = `
    <svg class="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
      <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
      <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
    </svg>
    <span>Evaluating with ICAP Rubric...</span>
  `;

  const sysPrompt = `You are the Chief Grader for ICAP (Institute of Chartered Accountants of Pakistan) Business English Communications and a Big-4 Senior Audit Partner.
Evaluate the student's submission rigorously according to official ICAP, British Council Aptis, and Big-4 professional corporate standards.

TASK CONTEXT:
- Document Type: ${formatCfg.name}
- Target Level: ${diffCfg.name} (Expected length: ${diffCfg.rangeLabel})
- Active Scenario Requirement: "${scenarioTaskText.textContent}"

RUBRIC BREAKDOWN (Total: 100):
1. Task Achievement & Scope (25 pts): Did the student cover all scenario facts, figures, and required actions?
2. Professional Tone & Register (25 pts): Formal corporate neutrality. Zero slang, zero emotional language. Penalize archaic subcontinent clichés ("kindly do the needful", "revert back", "I am agree").
3. Lexical Resource & CA Precision (25 pts): Accurate accounting/audit terminology, clear collocations.
4. Grammatical Range & Accuracy (25 pts): Proper verb tenses, subject-verb agreement, varied sentence structures, punctuation.

HEATMAP REQUIREMENT:
Split the student's draft into individual sentences. For EVERY sentence, evaluate:
- "original": Exact student sentence
- "corrected": Executive Big-4 polish version
- "errorType": One of ["Pakistani Corporate Cliché", "Subject-Verb Agreement", "Preposition / Collocation", "Verb Tense Mismatch", "Informal Tone / Slang", "Punctuation / Run-on", "Lexical Precision", "None (Perfect Phrasing)"]
- "explanation": Concrete pedagogical explanation of why the change was made.

RETURN STRICTLY JSON in this format:
{
  "score": 82,
  "band": "CA Professional / CEFR C1",
  "cefr": "C1 Advanced",
  "taskAchievement": { "score": 22, "comment": "Directly covered inventory shortage and scope extension." },
  "toneRegister": { "score": 21, "comment": "Formal and objective tone maintained throughout." },
  "lexicalPrecision": { "score": 19, "comment": "Solid accounting vocabulary (substantive testing, variance)." },
  "grammaticalRange": { "score": 20, "comment": "Good sentence variety with appropriate transitions." },
  "subjectFeedback": "Specific critique of the subject line clarity, specificity, and executive brevity.",
  "executivePolish": "A pristine, gold-standard full rewrite of the student's draft as a Big-4 Partner would write it.",
  "heatmap": [
    {
      "original": "Sentence from student...",
      "corrected": "Corrected executive version...",
      "errorType": "Category Name",
      "explanation": "Clear reason for the correction."
    }
  ],
  "actionPlan": [
    "Next step 1 to reach band 90+",
    "Next step 2 for exam success"
  ]
}`;

  const userPrompt = `DOCUMENT HEADER:
Recipient: ${recipient}
Secondary/Ref: ${secondary}
Subject / Title: ${subjectLine}

BODY DRAFT:
"""
${text}
"""

Please execute a full surgical ICAP diagnostic analysis.`;

  const aiUnavailablePanel = document.getElementById('aiUnavailablePanel');
  const aiUnavailableReason = document.getElementById('aiUnavailableReason');
  if (aiUnavailablePanel) aiUnavailablePanel.classList.add('hidden');

  try {
    const data = await callGeminiAPI(sysPrompt, userPrompt, null, { temperature: 0.3 });
    if (!data || typeof data !== 'object' || typeof data.score !== 'number') {
      throw new AiUnavailableError('AI evaluation returned an incomplete response.');
    }
    renderDiagnosticDashboard(data);
  } catch (error) {
    console.warn("AI Evaluation unavailable:", error);
    feedbackDashboard.classList.add('hidden');
    if (aiUnavailablePanel) {
      aiUnavailablePanel.classList.remove('hidden');
      if (aiUnavailableReason) {
        aiUnavailableReason.textContent =
          `${error?.message || 'AI evaluation is currently unavailable.'} No score was recorded. Add a Gemini API key in Settings or review your draft with the benchmark and checklist below.`;
      }
      aiUnavailablePanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    showToast('AI evaluation unavailable. Review offline checklist & benchmark.', 'warning');
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.innerHTML = originalBtnContent;
  }
}

function renderDiagnosticDashboard(data) {
  const aiUnavailablePanel = document.getElementById('aiUnavailablePanel');
  if (aiUnavailablePanel) aiUnavailablePanel.classList.add('hidden');

  feedbackDashboard.classList.remove('hidden');
  lastAnalyzedDraft = data.executivePolish || '';

  const score = Math.max(0, Math.min(100, Math.round(Number(data.score) || 0)));
  const durationSeconds = draftStartTime
    ? Math.min(2400, Math.max(1, Math.round((Date.now() - draftStartTime) / 1000)))
    : 0;
  draftStartTime = null;

  // Record genuinely evaluated submission as practice
  recordTestCompletion("Writing", score, `Business Writing (${FORMAT_CONFIG[currentFormat].name})`, 1, {
    kind: 'practice',
    durationSeconds,
    topicStats: {
      'Writing Tone & Structure': {
        correct: Math.round(score / 10),
        total: 10
      }
    }
  });

  // 1. Overall Score & Gauge
  scoreValue.textContent = score;
  scoreCircle.style.strokeDasharray = `${score}, 100`;

  let bandColorClass = 'text-[#B58A43]';
  let bandTextClass = 'text-[#B45309]';
  if (score >= 80) {
    bandColorClass = 'text-[#15803D]';
    bandTextClass = 'text-[#15803D]';
  } else if (score >= 60) {
    bandColorClass = 'text-[#167A68]';
    bandTextClass = 'text-[#167A68]';
  }

  scoreCircle.className.baseVal = `transition-all duration-1000 ease-out ${bandColorClass}`;
  bandRating.className = `text-lg font-black mt-0.5 ${bandTextClass}`;
  bandRating.textContent = data.band || "Practice Evaluation";
  cefrBandBadge.textContent = `Practice Estimate: ${data.cefr || 'Evaluated'}`;

  // 2. 4-Pillar Breakdown Bars
  const clampSub = (val) => Math.max(0, Math.min(25, Math.round(Number(val) || 0)));
  const taskPts = clampSub(data.taskAchievement?.score);
  scoreTaskAchieve.textContent = `${taskPts} / 25`;
  barTaskAchieve.style.width = `${(taskPts / 25) * 100}%`;
  descTaskAchieve.textContent = data.taskAchievement?.comment || 'Evaluated against scenario goals.';

  const tonePts = clampSub(data.toneRegister?.score);
  scoreToneRegister.textContent = `${tonePts} / 25`;
  barToneRegister.style.width = `${(tonePts / 25) * 100}%`;
  descToneRegister.textContent = data.toneRegister?.comment || 'Corporate register evaluated.';

  const lexPts = clampSub(data.lexicalPrecision?.score);
  scoreLexical.textContent = `${lexPts} / 25`;
  barLexical.style.width = `${(lexPts / 25) * 100}%`;
  descLexical.textContent = data.lexicalPrecision?.comment || 'Technical register evaluated.';

  const gramPts = clampSub(data.grammaticalRange?.score);
  scoreGrammar.textContent = `${gramPts} / 25`;
  barGrammar.style.width = `${(gramPts / 25) * 100}%`;
  descGrammar.textContent = data.grammaticalRange?.comment || 'Grammar and cohesion evaluated.';

  // 3. Subject Feedback
  subjectFeedbackText.textContent = data.subjectFeedback || "Subject line reviewed.";

  // 4. Executive Polish Benchmark
  executivePolishBox.textContent = data.executivePolish || "";

  // 5. Heatmap Table (escaped against XSS)
  const rows = (Array.isArray(data.heatmap) ? data.heatmap : []).map(row => {
    const errType = String(row.errorType || 'Review');
    const isError = !errType.toLowerCase().includes('none') && !errType.toLowerCase().includes('perfect');
    const origBg = isError
      ? 'bg-[#FEE2E2] text-[#991B1B] border border-[#FECACA]'
      : 'text-[#172B3A]';
    const corrBg = isError
      ? 'bg-[#DCFCE7] text-[#15803D] border border-[#BBF7D0] font-medium'
      : 'text-[#172B3A]';
    const badgeColor = isError
      ? 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]'
      : 'bg-[#DCFCE7] text-[#15803D] border-[#BBF7D0]';

    return `
      <tr class="heatmap-row transition-colors">
        <td class="px-6 py-4 border-b border-[#DDE4DF] align-top">
          <div class="p-2.5 rounded-xl ${origBg}">${escapeHtml(row.original)}</div>
        </td>
        <td class="px-6 py-4 border-b border-[#DDE4DF] align-top">
          <div class="p-2.5 rounded-xl ${corrBg}">${escapeHtml(row.corrected)}</div>
        </td>
        <td class="px-6 py-4 border-b border-[#DDE4DF] align-top">
          <span class="inline-block px-2.5 py-1 rounded-md text-[11px] font-extrabold border ${badgeColor}">
            ${escapeHtml(errType)}
          </span>
        </td>
        <td class="px-6 py-4 border-b border-[#DDE4DF] align-top text-[#64727D] text-xs leading-relaxed">
          ${escapeHtml(row.explanation)}
        </td>
      </tr>
    `;
  }).join('');

  heatmapBody.innerHTML = rows;

  // 6. Action Plan (escaped)
  if (Array.isArray(data.actionPlan) && data.actionPlan.length > 0) {
    examinerActionPlanList.innerHTML = data.actionPlan.map(item => `
      <div class="flex items-start gap-2">
        <span class="text-[#167A68] font-bold">•</span>
        <span>${escapeHtml(item)}</span>
      </div>
    `).join('');
  } else {
    examinerActionPlanList.innerHTML = `
      <div class="flex items-start gap-2">
        <span>• Review the sentence adjustments above and practice another scenario to strengthen register.</span>
      </div>
    `;
  }

  setTimeout(() => {
    feedbackDashboard.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, 100);
}

// -------------------------------------------------------------
// 11. TEMPLATES LIBRARY RENDERER & ACTIONS
// -------------------------------------------------------------
function renderTemplatesGrid(filter = 'all') {
  let list = TEMPLATES_LIBRARY;
  if (filter !== 'all') {
    list = list.filter(t => t.format === filter);
  }

  templatesGridContainer.innerHTML = list.map(item => {
    const formatInfo = FORMAT_CONFIG[item.format] || FORMAT_CONFIG.email;
    const diffInfo = DIFFICULTY_CONFIG[item.difficulty] || DIFFICULTY_CONFIG.intermediate;

    return `
      <div class="bg-white rounded-3xl border border-[#DDE4DF] p-6 space-y-4 shadow-sm hover:shadow-md transition-all flex flex-col justify-between">
        <div class="space-y-3">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs font-bold px-2.5 py-1 rounded-lg bg-[#EDF1EE] text-[#167A68] border border-[#DDE4DF] flex items-center gap-1">
              <span>${formatInfo.icon}</span>
              <span>${formatInfo.name}</span>
            </span>
            <span class="text-[10px] font-extrabold px-2.5 py-0.5 rounded-full border ${diffInfo.badgeClass}">
              ${item.difficultyLabel}
            </span>
          </div>

          <h3 class="text-base font-black text-[#172B3A] leading-snug">
            ${item.title}
          </h3>

          <p class="text-xs text-[#64727D] leading-relaxed">
            ${item.description}
          </p>

          <div class="p-3 bg-[#EDF1EE] rounded-xl border border-[#DDE4DF] text-[11px] font-mono text-[#172B3A] line-clamp-3">
            ${item.preview}
          </div>
        </div>

        <div class="pt-4 border-t border-[#DDE4DF] flex items-center gap-2">
          <button type="button" data-template-id="${item.id}"
            class="load-template-btn flex-1 py-2 px-3 rounded-xl bg-[#167A68] hover:bg-[#105B50] text-white text-xs font-bold shadow-xs transition-all cursor-pointer flex items-center justify-center gap-1.5">
            <span>📝 Load in Workspace</span>
          </button>
        </div>
      </div>
    `;
  }).join('');

  // Attach click events
  templatesGridContainer.querySelectorAll('.load-template-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-template-id');
      loadTemplateIntoWorkspace(id);
    });
  });
}

function loadTemplateIntoWorkspace(templateId) {
  const tpl = TEMPLATES_LIBRARY.find(t => t.id === templateId);
  if (!tpl) return;

  // Set format & difficulty
  setFormat(tpl.format);
  setDifficulty(tpl.difficulty);

  // Switch to workspace tab
  switchLabTab('workspace');

  // Load boilerplate
  const cfg = FORMAT_CONFIG[tpl.format];
  writingArea.innerText = cfg.boilerplate;
  writingArea.dispatchEvent(new Event('input'));

  showToast(`Loaded ${tpl.title} into your workspace!`);
  writingArea.focus();
}

// -------------------------------------------------------------
// 12. TAB SWITCHING
// -------------------------------------------------------------
function switchLabTab(tabKey) {
  labModeTabs.forEach(tab => {
    const isTarget = tab.getAttribute('data-tab') === tabKey;
    tab.classList.toggle('active', isTarget);
    tab.classList.toggle('bg-[#167A68]', isTarget);
    tab.classList.toggle('text-white', isTarget);
    tab.classList.toggle('bg-white', !isTarget);
    tab.classList.toggle('text-[#172B3A]', !isTarget);
  });

  viewWorkspace.classList.toggle('hidden', tabKey !== 'workspace');
  viewMasterclass.classList.toggle('hidden', tabKey !== 'masterclass');
  viewTemplates.classList.toggle('hidden', tabKey !== 'templates');

  if (tabKey === 'templates') {
    renderTemplatesGrid();
  }
}

// -------------------------------------------------------------
// 13. CONNECTOR INSERT MODAL
// -------------------------------------------------------------
function renderConnectorModalList() {
  connectorListContainer.innerHTML = CONNECTORS_LIST.map(group => `
    <div class="space-y-1.5">
      <span class="text-[11px] font-black uppercase tracking-wider text-[#167A68]">${group.group}</span>
      <div class="flex flex-wrap gap-1.5">
        ${group.items.map(item => `
          <button type="button" data-connector="${item}"
            class="insert-single-connector-btn px-2.5 py-1 rounded-lg bg-[#EDF1EE] hover:bg-[#DDE4DF] text-[#172B3A] text-xs font-semibold border border-[#DDE4DF] transition-colors cursor-pointer">
            ${item}
          </button>
        `).join('')}
      </div>
    </div>
  `).join('');

  connectorListContainer.querySelectorAll('.insert-single-connector-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const conn = btn.getAttribute('data-connector');
      insertTextAtCursor(` ${conn} `);
      connectorModal.classList.add('hidden');
      connectorModal.classList.remove('flex');
    });
  });
}

function insertTextAtCursor(text) {
  writingArea.focus();
  document.execCommand('insertText', false, text);
  writingArea.dispatchEvent(new Event('input'));
}

// -------------------------------------------------------------
// 14. EVENT LISTENERS INITIALIZATION
// -------------------------------------------------------------
document.addEventListener('DOMContentLoaded', () => {
  updateHeaderGreetings();

  // 1. Format pills
  formatPills.forEach(btn => {
    btn.addEventListener('click', () => {
      const fmt = btn.getAttribute('data-format');
      setFormat(fmt);
    });
  });

  // 2. Difficulty pills
  difficultyPills.forEach(btn => {
    btn.addEventListener('click', () => {
      const diff = btn.getAttribute('data-difficulty');
      setDifficulty(diff);
    });
  });

  // 3. Navigation Mode Tabs
  labModeTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const mode = tab.getAttribute('data-tab');
      switchLabTab(mode);
    });
  });

  // 4. Scenario Actions
  if (generateScenarioBtn) {
    generateScenarioBtn.addEventListener('click', generateDynamicScenario);
  }

  if (loadBoilerplateBtn) {
    loadBoilerplateBtn.addEventListener('click', () => {
      const cfg = FORMAT_CONFIG[currentFormat];
      writingArea.innerText = cfg.boilerplate;
      writingArea.dispatchEvent(new Event('input'));
      showToast(`Loaded ${cfg.name} boilerplate structure.`);
    });
  }

  if (aiCoachHintsBtn) {
    aiCoachHintsBtn.addEventListener('click', () => {
      aiCoachBox.classList.toggle('hidden');
    });
  }

  if (closeAiCoachBtn) {
    closeAiCoachBtn.addEventListener('click', () => aiCoachBox.classList.add('hidden'));
  }

  if (viewBenchmarkBtn) {
    viewBenchmarkBtn.addEventListener('click', () => {
      benchmarkSolutionBox.classList.toggle('hidden');
    });
  }

  if (closeBenchmarkBtn) {
    closeBenchmarkBtn.addEventListener('click', () => benchmarkSolutionBox.classList.add('hidden'));
  }

  // 5. Workspace Input & Editor Toolbar
  document.querySelectorAll('.editor-cmd-btn[data-editor-cmd]').forEach(btn => {
    btn.addEventListener('click', () => {
      const cmd = btn.getAttribute('data-editor-cmd');
      if (cmd && writingArea) {
        writingArea.focus();
        document.execCommand(cmd, false, null);
      }
    });
  });

  const showOfflineBenchmarkBtn = document.getElementById('showOfflineBenchmarkBtn');
  if (showOfflineBenchmarkBtn) {
    showOfflineBenchmarkBtn.addEventListener('click', () => {
      benchmarkSolutionBox.classList.remove('hidden');
      benchmarkSolutionBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  if (writingArea) {
    writingArea.addEventListener('input', handleWritingInput);
  }
  [inputRecipientTo, inputSecondaryField, inputSubject].forEach(el => {
    if (el) el.addEventListener('input', saveLabDraft);
  });

  if (clearWorkspaceBtn) {
    clearWorkspaceBtn.addEventListener('click', async () => {
      const confirmed = await showConfirmModal({
        title: 'Clear Draft',
        message: 'Are you sure you want to clear your current draft?',
        confirmText: 'Clear Draft',
        danger: true
      });
      if (confirmed) {
        writingArea.innerHTML = '';
        clearLabDraft();
        draftStartTime = null;
        writingArea.dispatchEvent(new Event('input'));
        feedbackDashboard.classList.add('hidden');
        const aiUnavailablePanel = document.getElementById('aiUnavailablePanel');
        if (aiUnavailablePanel) aiUnavailablePanel.classList.add('hidden');
      }
    });
  }

  // 6. Analyze Button
  if (analyzeBtn) {
    analyzeBtn.addEventListener('click', analyzeDraftWithAI);
  }

  // 7. Copy Polish Button
  if (copyPolishBtn) {
    copyPolishBtn.addEventListener('click', () => {
      if (!lastAnalyzedDraft) return;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(lastAnalyzedDraft).then(() => {
          showToast("Executive Polish copied to clipboard!");
        });
      } else {
        showToast("Draft ready to copy!");
      }
    });
  }

  // 8. Connector Modal
  if (insertSignpostBtn) {
    insertSignpostBtn.addEventListener('click', () => {
      renderConnectorModalList();
      connectorModal.classList.remove('hidden');
      connectorModal.classList.add('flex');
    });
  }

  if (closeConnectorModalBtn) {
    closeConnectorModalBtn.addEventListener('click', () => {
      connectorModal.classList.add('hidden');
      connectorModal.classList.remove('flex');
    });
  }

  if (connectorModal) {
    connectorModal.addEventListener('click', (e) => {
      if (e.target === connectorModal) {
        connectorModal.classList.add('hidden');
        connectorModal.classList.remove('flex');
      }
    });
  }

  // 9. Template Filter Tabs
  if (templateFilterTabs) {
    const tTabs = templateFilterTabs.querySelectorAll('.template-filter-btn');
    tTabs.forEach(btn => {
      btn.addEventListener('click', () => {
        tTabs.forEach(b => {
          b.classList.remove('bg-[#167A68]', 'text-white', 'active');
          b.classList.add('bg-[#EDF1EE]', 'text-[#172B3A]');
        });
        btn.classList.add('bg-[#167A68]', 'text-white', 'active');
        btn.classList.remove('bg-[#EDF1EE]', 'text-[#172B3A]');

        const filter = btn.getAttribute('data-filter');
        renderTemplatesGrid(filter);
      });
    });
  }

  // Initial Load & Restore Saved Lab Draft
  setFormat('email');
  setDifficulty('intermediate');
  restoreLabDraft();
});
