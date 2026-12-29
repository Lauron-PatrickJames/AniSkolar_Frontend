import type { EligibilityRules } from '../data/requirementCatalog';

// DLSU-D grades run 0.00–4.00, higher is better; 0.00 is a failing grade.
export interface GpaRequirement {
  // 'apply': needed to qualify. 'keep': needed to keep the scholarship
  // each semester (retention).
  stage: 'apply' | 'keep';
  minGpa?: number;        // at least this GPA
  minGrade?: number;      // no single grade lower than this
  noFailingGrade?: boolean;
  // Only upperclassmen are held to it (e.g. SFAG freshmen qualify by their
  // high school average instead).
  continuingOnly?: boolean;
  // What a GPA can't confirm, e.g. ranking in the top 30%.
  note?: string;
  // Only members of this group can get it, e.g. 'NROTC officers'.
  audience?: string;
  // An 'apply' rule that grantees must also keep every semester to renew.
  keepToo?: boolean;
}

export interface Scholarship {
  id: string;
  name: string;
  category: 'Academic' | 'Financial' | 'Athletic' | 'Leadership' | 'Others';
  description: string;
  benefits: string[];
  // Generated from `rules` + `customEligibility` (deriveScholarship in
  // data/scholarships.ts); what students read.
  eligibility: string[];
  // Ticked rules from the shared catalog (data/requirementCatalog.ts) and
  // extra lines that aren't checked.
  rules?: EligibilityRules;
  customEligibility?: string[];
  // Ticked catalog documents and documents not on the list. For the
  // standard and SFAG forms these are the upload slots; for POLCA and
  // Alumni, documentKeys mirrors their fixed documentSlots.
  documentKeys?: string[];
  customDocuments?: string[];
  // Created by the AdSO (stored in the database, standard form) rather
  // than built in.
  custom?: boolean;
  referenceCode?: string;
  // No renewals: approved scholars keep it until they graduate or stop
  // (POLCA). Same as noRenewal in the backend's data/scholarships.js.
  noRenewal?: boolean;
  // A one-semester grant (always with noRenewal), e.g. the USG's SFAG: it
  // ends with its semester and the student applies again in the next call.
  // Same as oneSemester in the backend.
  oneSemester?: boolean;
  // No application: the office adds its scholars itself (the SDO, from
  // its tryouts; AddScholarDialog). Same as directAward in the backend.
  directAward?: boolean;
  // At most this many current scholars per college (POLCA: 2).
  slotsPerCollege?: number;
  // At most this many current scholars in all, campus-wide (Alumni: 2).
  totalSlots?: number;
  eligibilityCriteria?: {
    yearLevels?: string[];       // e.g. ['1st Year'] — omit if open to all
    applicantType?: 'incoming' | 'continuing' | 'any';
    // --- Apply-time rules (checked in the application form, see
    // checkApplyEligibility in utils/eligibility.ts). These need answers
    // the student profile doesn't hold, so they can't filter the list.
    minHsGeneralAverage?: number;  // e.g. 85
    minHsSubjectGrade?: number;    // e.g. 80 = "no grade in the 70s"
    requiresNoBoardRelation?: boolean;
    alumniRelation?: {
      institutions: string[];
      relationships: string[];     // allowed degrees of consanguinity
    };
  };
  // Conditions a grantee must keep while holding the scholarship. Shown on
  // the details page only; never used to block an application.
  retentionConditions?: string[];
  // The scholarship's GPA rule in a form the GPA calculator, Explore and
  // the dashboard can check (utils/eligibility.ts). The wording students
  // read stays in `eligibility` / `retentionConditions`.
  gpaRequirement?: GpaRequirement;
  // Generated from the documents; the upload slots for standard / SFAG forms.
  requirements: string[];
  process: string[];
  // What students read, e.g. "June 16 – July 3, 2026": made from opensOn /
  // closesOn when they're picked, else the older typed text.
  deadline: string;
  // The application period, picked as dates (YYYY-MM-DD, Manila).
  // Applications are accepted only between them (applicationWindow).
  opensOn?: string;
  closesOn?: string;
  status: 'Open' | 'Closed' | 'Closing Soon';
  // The status the office set, before the picked dates close it (`status`
  // is what students see).
  setStatus?: 'Open' | 'Closed' | 'Closing Soon';
  // Determines which application form the applicant fills out.
  // 'sfag'     -> the full 5-tab detailed form (personal, contact/school,
  //               parents & guardian, siblings, assets/expenses & agreement)
  //               modeled on the real SFAG application, then document
  //               upload.
  // 'standard' -> the original short form (personal/academic fields) then
  //               document upload. Defaults to 'standard' if omitted, so
  //               existing scholarship entries don't need to specify this.
  // 'polca' / 'alumni' -> the grant-form wizard (GrantApplication.tsx):
  //               shared application-form sections, the POLCA evaluation
  //               sheet (polca only), slot-based document upload, drafts.
  applicationFormType?: ApplicationFormType;
  // 'online' (default): students apply through AniSkolar.
  // 'info': listed for information only — awarded by ranking, nomination
  // or recruitment. No Apply button; the backend
  // refuses applications. `availNote` says how the scholarship is awarded.
  applicationMode?: 'online' | 'info';
  availNote?: string;
  // No online application: the office students go to (e.g. "Sports
  // Development Office (SDO)").
  handledBy?: string;
  // An extra date the AdSO keeps up to date, e.g. varsity tryouts for the
  // Athletic Scholarship. Shown when scheduleLabel is set; `schedule` is
  // editable from the admin Scholarships page.
  scheduleLabel?: string;
  schedule?: string;
  // Picked date (YYYY-MM-DD) and time (HH:MM), and where; `schedule` is
  // made from them.
  scheduleOn?: string;
  scheduleTime?: string;
  scheduleVenue?: string;

  // Which office reviews the grant. Omitted = LSO. Office-scoped admins
  // only see their own office's applications.
  office?: ScholarshipOffice;
  provider?: {
    name: string;
    office?: string;
    address: string;
    contact?: string[];
  };
  formId?: string;            // e.g. "Scholarship Form No. 002"
  guidelinesNote?: string;    // e.g. "Approved by the Board of Trustees, July 20, 2024"
  targetApplicants?: string;
  submissionNote?: string;
  // Structured requirements for the grant-form flows. `requirements`
  // above is derived from these for display.
  documentSlots?: DocumentSlot[];
}

// AdSO-edited content for a scholarship (GET /api/scholarships), merged
// over the defaults in src/data/scholarships.ts by applyScholarshipOverrides.
export interface ScholarshipOverride {
  id: string;
  status?: Scholarship['status'];
  deadline?: string;
  opensOn?: string;
  closesOn?: string;
  description?: string;
  benefits?: string[];
  process?: string[];
  submissionNote?: string;
  schedule?: string;
  scheduleOn?: string;
  scheduleTime?: string;
  scheduleVenue?: string;
  rules?: EligibilityRules;
  customEligibility?: string[];
  documentKeys?: string[];
  customDocuments?: string[];
  // Slot limits replacing the code's (0 = no limit).
  totalSlots?: number;
  slotsPerCollege?: number;
  // The office's amounts and levels (data/officeForms.ts → numbers).
  officeNumbers?: Record<string, number>;
  // Scholarships the AdSO created: their fixed details.
  custom?: boolean;
  name?: string;
  office?: ScholarshipOffice;
  category?: Scholarship['category'];
  applicationMode?: 'online' | 'info';
  availNote?: string;
  handledBy?: string;
  referenceCode?: string;
  updatedAt?: string;
  updatedBy?: string;
}

export type ApplicationFormType = 'standard' | 'sfag' | 'polca' | 'alumni';
// Offices that run scholarships (backend data/offices.js).
export type ScholarshipOffice = 'LSO' | 'POLCA' | 'ALUMNI' | 'SDO' | 'VICISSITUDE' | 'ROTC' | 'USG' | 'HERALDO'
  | 'CICSSG' | 'CBAASG' | 'COEDSG' | 'CCJESG' | 'CEATSG' | 'CTHMSG' | 'COSSG';

// One requirement in a grant-form scholarship's document checklist.
export interface DocumentSlot {
  key: string;                 // stable id, mirrored in backend data/scholarships.js
  label: string;
  hint?: string;
  // 'form' = produced by the in-app form itself (nothing to upload).
  source?: 'upload' | 'form';
  // 'form' = the upload input lives inside a form section (2x2 photo,
  // utility bills) instead of the Documents step.
  placement?: 'documents' | 'form';
  multiple?: boolean;
  maxFiles?: number;
  // Several accepted document types for one slot; the student picks one.
  variants?: string[];
  optional?: boolean;
  // Conditional requirement (e.g. electricity bill only if they have electricity).
  requiredWhen?: (details: GrantApplicationDetails) => boolean;
}

export interface Announcement {
  id: string;
  title: string;
  date: string;
  description: string;
  content: string;
  category: 'General' | 'Update' | 'Deadline' | 'Event';
  // From GET /api/announcements/feed: the announcement's images (in display
  // order) and, when it was posted to the Facebook Page, its link.
  imageUrls?: string[];
  fbPermalink?: string | null;
  // The scholarship this announcement is about; it also shows on that
  // scholarship's details page.
  scholarshipId?: string | null;
  // The office that posted it, e.g. "Sports Development Office (SDO)" or a
  // duty office ("Office of the University Registrar").
  postedBy?: string | null;
  // ISO publish time (feed), for "new announcement" notifications.
  publishedAt?: string | null;
}

// --- Detailed SFAG application schema ------------------------------
// Mirrors the real 5-tab SFAG application form: Personal Info,
// Contact & School, Parents & Guardian, Siblings, and Assets/Expenses &
// Agreement. Used only when Scholarship.applicationFormType === 'sfag'.

export interface SfagPersonalInfo {
  lastName: string;
  firstName: string;
  middleInitial: string;
  suffix: string;
  studentNumber: string;
  course: string;
  yearLevel: string;
  placeOfBirth: string;
  dateOfBirth: string;
  age: string;
  civilStatus: string;
  gender: string;
  nationality: string;
  isPwd: boolean;
  religion: string;
  specifyReligion: string;
}

export interface SfagContactSchool {
  streetAddress: string;
  municipality: string;
  province: string;
  country: string;
  mobileNo: string;
  landlineNo: string;
  email: string;
  secondarySchool: string;
  schoolAddress: string;
  schoolType: 'Public' | 'Private';
}

export interface SfagParentInfo {
  fullName: string;
  occupation: string;
  company: string;
  companyTel: string;
  monthlyIncome: string;
  isSoloParent: boolean;
}

export interface SfagGuardianInfo {
  fullName: string;
  occupation: string;
  monthlyIncome: string;
  relationship: string;
  contactNo: string;
}

export interface SfagParentsGuardian {
  father: SfagParentInfo;
  mother: SfagParentInfo;
  guardian: SfagGuardianInfo;
}

export interface SfagSibling {
  id: string;
  fullName: string;
  socialStatus: string;
  civilStatus: string;
  age: string;
  schoolOrCompany: string;
  schoolType: 'Public' | 'Private' | 'N/A';
  tuitionOrIncome: string;
  isDlsudScholar: boolean;
}

export interface SfagAssetsExpenses {
  houseAndLot: string;
  automobile: string;
  incomeSources: string;
  combinedNonTaxableIncome: string;
  affidavitNonFilingIncomeTax: string;
  waterBill: string;
  electricityBill: string;
  telephoneBill: string;
  mobilePhoneBill: string;
  internetBill: string;
  amortizationHouse: string;
  amortizationAuto: string;
}

export interface SfagAgreement {
  certifyConsulted: boolean;
  certifyAccuracy: boolean;
}

export interface SfagApplicationDetails {
  personalInfo: SfagPersonalInfo;
  contactSchool: SfagContactSchool;
  parentsGuardian: SfagParentsGuardian;
  siblings: SfagSibling[];
  assetsExpenses: SfagAssetsExpenses;
  agreement: SfagAgreement;
  // The tuition discount applied for (stored as sfagPercentageRequested).
  requestedGrant?: number | null;
}

// --- Grant-form applications (POLCA / Alumni) ----------------------------
// Stored on the backend in the same section fields as the SFAG form
// (personalInfo, contactSchool, parentsGuardian, siblings, assetsExpenses,
// agreement) plus eligibilityAnswers and, for POLCA, evaluationSheet.
// Peso amounts are plain numbers; format them with formatPeso().

export type YesNo = 'Yes' | 'No' | 'N/A' | '';

export interface GrantStudentData {
  lastName: string;
  firstName: string;
  middleName: string;
  studentNumber: string;
  course: string;
  yearLevel: string;
  dateOfBirth: string;
  placeOfBirth: string;
  civilStatus: string;
  gender: string;
  citizenship: string;
  religion: string;
  email: string;
  secondarySchool: string;
  secondarySchoolType: 'Public' | 'Private' | '';
}

// 'Not applicable': not part of the student's life (solo-parent
// household, unknown parent). Missing on older drafts = 'Living'.
export type GrantParentStatus = 'Living' | 'Deceased' | 'Not applicable';

export interface GrantParentInfo {
  name: string;
  occupation: string;
  monthlyIncome: number;
  status?: GrantParentStatus;
}

export interface GrantGuardianInfo {
  name: string;
  relationship: string;
  address: string;
  landlineNo: string;
  mobileNo: string;
}

export interface GrantParentsGuardian {
  father: GrantParentInfo;
  mother: GrantParentInfo;
  guardian: GrantGuardianInfo;
}

export interface GrantContact {
  streetAddress: string;
  barangay: string;
  municipality: string;
  province: string;
  landlineNo: string;
  mobileNo: string;
}

export interface GrantSibling {
  id: string;
  name: string;
  civilStatus: string;
  age: number;
  school: string;          // if studying
  yearLevel: string;       // if studying
  schoolType: 'Public' | 'Private' | 'N/A';
  company: string;         // if employed
}

export interface GrantFinancialInfo {
  houseTenure: 'Owned' | 'Rented' | 'Mortgaged' | '';
  houseValue: string;            // VALUE_BRACKETS
  hasAutomobile: YesNo;
  automobileValue: string;       // VALUE_BRACKETS
  familyIncomeBracket: string;   // combined family monthly income
  monthlyExpensesBracket: string;
}

export interface GrantCertification {
  agreed: boolean;
  applicantName: string;
  parentGuardianName: string;
}

export interface GrantEligibilityAnswers {
  // POLCA
  hsGeneralAverage?: number | null;
  lowestHsGrade?: number | null;
  notRelatedToBoardMember?: boolean;
  // Alumni
  alumnusName?: string;
  relationship?: string;
  institution?: string;
  batchYear?: string;
}

// --- POLCA evaluation sheet (Financial Aid Grantee Personal Information Sheet)

export interface SchoolRecord {
  schoolName: string;
  address: string;
  yearGraduated: string;
  type: 'Public' | 'Semi-Private' | 'Private' | '';
}

export interface FinancingSource {
  checked: boolean;
  specify: string;
  amountPerSem: number;
}

export interface HouseholdMember {
  name: string;
  age: number;
  highestDegree: string;
  school: string;
  employer: string;
  jobTitle: string;
  grossIncome: number;   // monthly
  living: 'Yes' | 'Yes - abroad' | 'No' | 'N/A' | '';
}

export interface EarningSibling {
  id: string;
  name: string;
  age: number;
  highestDegree: string;
  school: string;
  civilStatus: string;
  childrenCount: number;
  employer: string;
  jobTitle: string;
  grossIncome: number;
  livingWithFamily: 'Yes' | 'No - abroad' | 'No' | '';
}

export interface NonEarningSibling {
  id: string;
  name: string;
  age: number;
  civilStatus: string;
  childrenCount: number;
  isStudying: YesNo;
  highestLevel: string;
  school: string;
  withScholarship: YesNo;
}

export interface OtherContributor {
  id: string;
  name: string;
  relationship: string;
  contributionType: 'Monetary' | 'In Kind' | 'Etc.' | '';
  averageMonthly: number;
}

export interface VehicleEntry {
  count: number;
  models: string[];    // year/model of each, one per vehicle
}

export interface RealEstateEntry {
  id: string;
  kind: 'Residential' | 'Non-residential / Agricultural' | '';
  areaSqm: number;
  location: string;
  marketValue: number;
  earnsIncome: YesNo;
  monthlyIncome: number;
}

export interface EvaluationSheet {
  education: { elementary: SchoolRecord; juniorHigh: SchoolRecord; seniorHigh: SchoolRecord };
  boarding: { isBoarding: YesNo; monthlyFee: number };
  employment: { isEmployed: YesNo; type: 'Full time' | 'Part time' | ''; company: string; address: string; telNo: string };
  financing: {
    parents: boolean;
    relatives: boolean;
    self: boolean;
    otherScholarship: FinancingSource;
    educationalPlan: FinancingSource;
    others: FinancingSource;
  };
  memberships: {
    none: boolean;
    sportsCountryClub: boolean;
    serviceOrg: boolean;
    professionalAssociation: boolean;
    businessOrg: boolean;
    others: boolean;
    othersSpecify: string;
  };
  travel: {
    hasPassport: YesNo;
    passportDateIssued: string;   // the passport number is deliberately not collected
    traveledAbroad: YesNo;
    numberOfTrips: number;
    financedBy: 'Family' | 'Others' | '';
  };
  family: {
    coResiding: {
      father: boolean; mother: boolean; guardian: boolean; spouse: boolean;
      children: number; brothers: number; sisters: number; others: number;
    };
    parentsSeparated: YesNo;
    father: HouseholdMember;
    mother: HouseholdMember;
    spouse: HouseholdMember;
    guardian: HouseholdMember;
    earningSiblings: EarningSibling[];
    nonEarningSiblings: NonEarningSibling[];
    otherContributors: OtherContributor[];
  };
  assets: {
    incomeSources: string[];
    incomeSourcesOther: string;
    electricity: { has: YesNo; lastBill: number };
    water: { has: YesNo; lastBill: number };
    cableTv: YesNo;
    internet: YesNo;
    house: { status: string; monthlyAmount: number; othersSpecify: string };
    floorAreaSqm: number;
    bedrooms: number;
    bathrooms: number;
    vehicles: Record<string, VehicleEntry>;
    hasCreditCards: YesNo;
    realEstate: RealEstateEntry[];
    boarders: { has: YesNo; monthlyIncome: number };
  };
  statements: {
    applicant: { agreed: boolean; name: string; date: string };
    parent: { agreed: boolean; name: string; date: string };
  };
}

export interface GrantApplicationDetails {
  personalInfo: GrantStudentData;
  contactSchool: GrantContact;
  parentsGuardian: GrantParentsGuardian;
  siblings: GrantSibling[];
  assetsExpenses: GrantFinancialInfo;
  agreement: GrantCertification;
  eligibilityAnswers: GrantEligibilityAnswers;
  evaluationSheet?: EvaluationSheet;   // POLCA only
}

// A document as stored on the backend (models/Application.js).
export interface StoredDocument {
  docType: string;
  slotKey?: string;
  variant?: string;
  fileId: string;
  filename: string;
  mimetype?: string;
  size?: number;
}

// POLCA "For POLCA use only" box. Admin-only — never returned to students.
export interface PolcaAdminFields {
  dateReceived?: string;
  receivedBy?: string;
  applicantType?: 'New' | 'Old';
  gpa?: number;
  updatedBy?: string;
  updatedAt?: string;
}

export interface Application {
  id: string;
  scholarshipId: string;
  scholarshipName: string;
  personalInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    studentNumber: string;
  };
  program: string;
  yearLevel: string;
  gpa: string;
  documents: { name: string; uploaded: boolean; fileName?: string }[];
  status: 'Under Evaluation' | 'Approved' | 'Rejected' | 'Needs Revision';
  reviewNote?: string;
  submittedAt: string;
  // When the office last decided (approved, rejected, asked for changes).
  reviewedAt?: string | null;
  referenceCode?: string;
  // An approved scholarship that ended: graduated, stopped, or declined by
  // the student for another one.
  endedAt?: string | null;
  endReason?: 'Graduated' | 'Stopped' | 'Declined' | 'Not Renewed' | null;
  // Added by the office without an application (the SDO's tryouts).
  awardedDirectly?: boolean;
  // SFAG: the tuition discount applied for, and the one granted.
  sfagPercentageRequested?: number | null;
  sfagPercentage?: number | null;
  // Scholarships that interview applicants (POLCA): the schedule the
  // office set, once set.
  interview?: { mode?: 'onsite' | 'online'; date: string; time?: string; venue?: string };
  // Present only for applications submitted through the detailed SFAG
  // Grant form (applicationFormType === 'sfag'). Holds the full 5-tab
  // dataset in addition to the summary fields above.
  sfagDetails?: SfagApplicationDetails;
  applicationFormType?: ApplicationFormType;
  office?: ScholarshipOffice;
  // Present only for grant-form applications ('polca' / 'alumni'),
  // mapped from the stored sections in App.tsx's toFrontendApplication.
  grantDetails?: GrantApplicationDetails;
  storedDocuments?: StoredDocument[];
}

export type GuardianType = 'father' | 'mother' | 'other';

// A partial profile update for PATCH /api/students/me (values as sent).
export type ProfileChanges = Record<string, string | number | boolean | undefined | DeclaredScholarship[]>;
export interface SaveResult { ok: boolean; error?: string }

// Groups of academic details verified together (Student.verification):
// program (program, course, college), enrollment (year level, section), gpa.
export type VerificationGroup = 'program' | 'enrollment' | 'gpa';

export interface FieldVerification {
  verifiedAt: string;
  verifiedBy?: string;
  verifiedByName?: string;
  office?: string;      // 'LSO' (AdSO), 'POLCA', 'ALUMNI'
}

// What a correction request is about: a verified academic group, or the
// identity details students can't change after sign-up.
export type CorrectionGroup = VerificationGroup | 'personal';

export interface CorrectionRequest {
  _id?: string;
  group: CorrectionGroup;
  message: string;
  status: 'open' | 'resolved';
  createdAt: string;
  resolvedAt?: string;
}

export interface StudentProfile {
  studentNumber: string;
  // The Clerk user id this profile is linked to (models/Student.js's
  // clerkId field). Used to scope browser-local state (e.g. the
  // in-progress application draft in ApplyScholarship.tsx) per account,
  // so switching Clerk accounts on the same browser/device can never
  // inherit another account's localStorage data even without an
  // intervening logout.
  clerkId?: string;
  // Full display name.
  name: string;
  // Name parts, stored separately (never split from `name`): first and
  // last from the university account, middle entered by the student.
  firstName?: string;
  middleName?: string;
  lastName?: string;
  // Jr., Sr., II, III, IV or V (optional).
  nameSuffix?: string;
  course: string;
  college: string;
  yearLevel: string;
  email: string;
  gpa: string;
  avatarUrl?: string;

  // Personal Details
  programCode?: string;
  section?: string;
  dateOfBirth?: string;
  nationality?: string;
  placeOfBirth?: string;
  civilStatus?: string;

  // Contact Information
  homeAddress?: string;
  cityMunicipality?: string;
  province?: string;
  zipCode?: string;
  country?: string;
  telephoneNumber?: string;
  mobileNumber?: string;

  // Parents / Guardian Information
  fatherName?: string;
  fatherContactNo?: string;
  fatherDeceased?: boolean;
  // Not part of the student's life (solo-parent household, unknown parent).
  fatherAbsent?: boolean;
  motherName?: string;
  motherContactNo?: string;
  motherDeceased?: boolean;
  motherAbsent?: boolean;
  // Who the guardian is; 'father' / 'mother' mirror that parent into the
  // guardian fields on save (backend routes/students.js).
  guardianType?: GuardianType;
  guardianName?: string;
  guardianRelationship?: string;
  guardianAddress?: string;
  guardianAddressSameAsHome?: boolean;
  guardianContactNo?: string;

  // Scholarships the student says they hold (incl. from before AniSkolar
  // and outside grants). Self-declared; declaredScholarshipsAt is when they
  // answered, so an empty list then means "none".
  declaredScholarships?: DeclaredScholarship[];
  declaredScholarshipsAt?: string;
  // Still has to agree to the current Data Privacy Act notice (computed by
  // the backend from privacyConsents; see PrivacyConsentPage).
  privacyConsentNeeded?: boolean;

  // Academic details are self-reported until an office verifies them,
  // per group; a verified group can't be edited by the student.
  verification?: Partial<Record<VerificationGroup, FieldVerification>>;
  // Set when the student confirmed their details at the old full sign-up.
  profileConfirmedAt?: string;
  // Set when the student first saved a complete Personal details section.
  // Either one locks the identity details (name, birth details, nationality,
  // civil status): only the AdSO changes them afterwards.
  identityConfirmedAt?: string;
  correctionRequests?: CorrectionRequest[];
  // Computed by the backend on every read (utils/profileCompletion.js),
  // never stored. Missing from older backends: treat as unknown.
  completion?: ProfileCompletion;
}

// Who funds a declared scholarship: DLSU-D or its benefactors, or an
// outside grantor (DOST, CHED, LGU, company).
export type DeclaredFunding = 'internal' | 'external';
export interface DeclaredScholarship {
  name: string;
  funding: DeclaredFunding;
}

// Profile sections that fill in over time (Profile page, or saved from an
// application). 'academic' also holds the onboarding core.
export type ProfileSectionKey = 'academic' | 'personal' | 'contact' | 'family';

export interface ProfileSectionCompletion {
  key: ProfileSectionKey;
  label: string;
  complete: boolean;
  // Required fields still empty (StudentProfile keys).
  missing: (keyof StudentProfile)[];
  required: number;
}

export interface ProfileCompletion {
  // Student number, program, year level and GPA (not for 1st years): the
  // portal sends a student without these to onboarding.
  coreComplete: boolean;
  // Required fields filled, across every section (0–100).
  percent: number;
  complete: boolean;
  sections: ProfileSectionCompletion[];
}