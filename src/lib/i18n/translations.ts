export type Locale = "en" | "ur";

// Keyed strings for Urdu, used ONLY inside the authenticated portal
// (sidebar, topbar, account menu) - never on the public login screen,
// which is always English regardless of whatever language the portal is
// set to. See LoginScreen.tsx for why.
export const translations = {
  "common.logout": { en: "Logout", ur: "لاگ آؤٹ" },
  "common.loading": { en: "Loading...", ur: "لوڈ ہو رہا ہے..." },
  "common.cancel": { en: "Cancel", ur: "منسوخ کریں" },
  "common.confirm": { en: "Confirm", ur: "تصدیق کریں" },

  // Admin sidebar / bottom nav - visible on every admin page, so this is
  // where switching to Urdu actually shows up across the portal chrome.
  "nav.dashboard": { en: "Dashboard", ur: "ڈیش بورڈ" },
  "nav.users": { en: "Users", ur: "صارفین" },
  "nav.hierarchy": { en: "Hierarchy", ur: "درجہ بندی" },
  "nav.steps": { en: "Steps", ur: "مراحل" },
  "nav.referrals": { en: "Referrals", ur: "حوالہ جات" },
  "nav.deposits": { en: "Deposits", ur: "ڈپازٹس" },
  "nav.commissions": { en: "Commissions", ur: "کمیشنز" },
  "nav.reports": { en: "Reports", ur: "رپورٹس" },
  "nav.referralLinks": { en: "Referral Links", ur: "ریفرل لنکس" },
  "nav.network": { en: "Network", ur: "نیٹ ورک" },
  "nav.overview": { en: "Overview", ur: "جائزہ" },
  "nav.group.people": { en: "People", ur: "افراد" },
  "nav.group.operations": { en: "Operations", ur: "آپریشنز" },

  "common.changePassword": { en: "Change Password", ur: "پاس ورڈ تبدیل کریں" },
  "common.signedInAs": { en: "Signed in as", ur: "بطور سائن ان" },
  "common.searchMenu": { en: "Search menu...", ur: "مینو تلاش کریں..." },
  "common.profile": { en: "Profile", ur: "پروفائل" },
  "common.pageGuide": {
    en: "Page guide - how this page is structured",
    ur: "صفحہ گائیڈ - یہ صفحہ کیسے ترتیب دیا گیا ہے",
  },

  // Admin dashboard (src/app/admin/page.tsx) - first main-content page
  // translated end to end; the rest of the admin pages follow the same
  // <Tr k="..."/> pattern as a next step.
  "dashboard.welcomeBack": { en: "Welcome back", ur: "خوش آمدید" },
  "dashboard.summary": {
    en: "A live summary of members, deposits, and commission across the network.",
    ur: "نیٹ ورک بھر میں ممبران، ڈپازٹس اور کمیشن کا لائیو خلاصہ۔",
  },
  "dashboard.totalMembers": { en: "Total members", ur: "کل ممبران" },
  "dashboard.activeMembers": { en: "Active members", ur: "فعال ممبران" },
  "dashboard.pendingDeposits": { en: "Pending deposits", ur: "زیر التواء ڈپازٹس" },
  "dashboard.totalCommissionsPaid": { en: "Total commissions paid", ur: "ادا شدہ کل کمیشن" },
  "dashboard.reviewNow": { en: "Review now", ur: "ابھی جائزہ لیں" },
  "dashboard.currentAccountant": { en: "Current accountant", ur: "موجودہ اکاؤنٹنٹ" },
  "dashboard.admins": { en: "Admins", ur: "ایڈمنز" },
  "dashboard.active": { en: "active", ur: "فعال" },
  "dashboard.recentActivity": { en: "Recent activity", ur: "حالیہ سرگرمی" },
  "dashboard.viewAll": { en: "View all", ur: "سب دیکھیں" },
  "dashboard.noEntriesYet": { en: "No entries yet", ur: "ابھی تک کوئی اندراج نہیں" },
  "dashboard.depositsWillShow": {
    en: "Deposit submissions will show up here.",
    ur: "ڈپازٹ کی درخواستیں یہاں ظاہر ہوں گی۔",
  },
  "dashboard.quickActions": { en: "Quick actions", ur: "فوری اقدامات" },
  "dashboard.manageUsers": { en: "Manage users", ur: "صارفین کا انتظام کریں" },
  "dashboard.viewHierarchy": { en: "View hierarchy", ur: "درجہ بندی دیکھیں" },
  "dashboard.reviewDeposits": { en: "Review deposits", ur: "ڈپازٹس کا جائزہ لیں" },
  "dashboard.openReports": { en: "Open reports", ur: "رپورٹس کھولیں" },
  "dashboard.noOneAssigned": { en: "No one is assigned yet.", ur: "ابھی تک کوئی مقرر نہیں ہوا۔" },
  "dashboard.promoteSomeone": { en: "Promote someone", ur: "کسی کو ترقی دیں" },
  "dashboard.unknownMember": { en: "Unknown member", ur: "نامعلوم رکن" },
  "dashboard.guideIntro": {
    en: "The cards below summarize membership and payouts at a glance. Recent activity shows the latest deposit submissions across everyone, and Quick actions jumps straight to the section you need.",
    ur: "نیچے دیے گئے کارڈز ایک نظر میں ممبرشپ اور ادائیگیوں کا خلاصہ دکھاتے ہیں۔ حالیہ سرگرمی سب کی تازہ ترین ڈپازٹ درخواستیں دکھاتی ہے، اور فوری اقدامات آپ کو براہ راست مطلوبہ سیکشن تک لے جاتا ہے۔",
  },
  "dashboard.guideHint": {
    en: "Use the sidebar search to jump to Users, Hierarchy, Deposits, or Reports.",
    ur: "صارفین، درجہ بندی، ڈپازٹس یا رپورٹس تک جانے کے لیے سائیڈبار سرچ استعمال کریں۔",
  },

  // Admin topbar branding (mobile strip)
  "common.referralPortal": { en: "Referral Portal", ur: "ریفرل پورٹل" },
  "common.panel": { en: "panel", ur: "پینل" },
  "common.approve": { en: "Approve", ur: "منظور کریں" },
  "common.reject": { en: "Reject", ur: "مسترد کریں" },

  // Accountant dashboard (src/app/accountant/page.tsx)
  "accountant.summary": {
    en: "A live summary of deposit verification and commission payouts.",
    ur: "ڈپازٹ کی تصدیق اور کمیشن کی ادائیگیوں کا لائیو خلاصہ۔",
  },
  "accountant.approvedDeposits": { en: "Approved deposits", ur: "منظور شدہ ڈپازٹس" },
  "accountant.totalVerifiedAmount": { en: "Total verified amount", ur: "کل تصدیق شدہ رقم" },
  "accountant.guideIntro": {
    en: "The cards below summarize deposit verification activity. Pending deposits need your review, and Recent activity shows the latest submissions from everyone.",
    ur: "نیچے دیے گئے کارڈز ڈپازٹ کی تصدیق کی سرگرمی کا خلاصہ دکھاتے ہیں۔ زیر التواء ڈپازٹس کو آپ کے جائزے کی ضرورت ہے، اور حالیہ سرگرمی سب کی تازہ ترین درخواستیں دکھاتی ہے۔",
  },
  "accountant.guideHint": {
    en: "Use Quick actions to jump straight to the Deposits page.",
    ur: "ڈپازٹس کے صفحے پر براہ راست جانے کے لیے فوری اقدامات استعمال کریں۔",
  },

  // Accountant deposits page (src/app/accountant/deposits/page.tsx)
  "deposits.verificationTitle": { en: "Deposit verification", ur: "ڈپازٹ کی تصدیق" },
  "deposits.pendingSuffix": {
    en: "deposit(s) awaiting review.",
    ur: "ڈپازٹس جائزے کے منتظر ہیں۔",
  },
  "deposits.nothingPending": { en: "Nothing pending right now.", ur: "فی الحال کچھ بھی زیر التواء نہیں ہے۔" },
  "deposits.loadError": { en: "Could not load deposits:", ur: "ڈپازٹس لوڈ نہیں ہو سکے:" },
  "deposits.unknownUser": { en: "Unknown user", ur: "نامعلوم صارف" },
  "deposits.cnic": { en: "CNIC:", ur: "شناختی کارڈ:" },
  "deposits.phone": { en: "Phone:", ur: "فون:" },
  "deposits.email": { en: "Email:", ur: "ای میل:" },
  "deposits.sentVia": { en: "Sent via", ur: "بھیجا گیا بذریعہ" },
  "deposits.from": { en: "from", ur: "از" },
  "deposits.trxId": { en: "TRX ID:", ur: "ٹرانزیکشن آئی ڈی:" },
  "deposits.amount": { en: "Amount:", ur: "رقم:" },
  "deposits.submitted": { en: "Submitted", ur: "جمع کرایا گیا" },
  "deposits.viewReceipt": { en: "View receipt", ur: "رسید دیکھیں" },
  "deposits.receiptUnavailable": { en: "Receipt unavailable", ur: "رسید دستیاب نہیں" },
  "deposits.rejectConfirm": {
    en: "Reject this deposit? The user's account will be marked rejected.",
    ur: "اس ڈپازٹ کو مسترد کریں؟ صارف کا اکاؤنٹ مسترد کے طور پر نشان زد ہو جائے گا۔",
  },

  // Toast messages for events with no server-provided success text
  // (role changes, deletes, copy actions) - admin/accountant portal only,
  // same as everything else under nav.*/dashboard.*/deposits.*.
  "toast.promotedAccountant": { en: "Promoted to accountant.", ur: "اکاؤنٹنٹ کے طور پر ترقی دے دی گئی۔" },
  "toast.promotedAdmin": { en: "Promoted to admin.", ur: "ایڈمن کے طور پر ترقی دے دی گئی۔" },
  "toast.demotedAccountant": { en: "Accountant access removed.", ur: "اکاؤنٹنٹ رسائی ہٹا دی گئی۔" },
  "toast.demotedAdmin": { en: "Admin access removed.", ur: "ایڈمن رسائی ہٹا دی گئی۔" },
  "toast.referralLinkDeleted": { en: "Referral link deleted.", ur: "ریفرل لنک حذف کر دیا گیا۔" },
  "toast.depositApproved": { en: "Deposit approved.", ur: "ڈپازٹ منظور کر لیا گیا۔" },
  "toast.depositRejected": { en: "Deposit rejected.", ur: "ڈپازٹ مسترد کر دیا گیا۔" },
  "toast.idCopied": { en: "ID copied.", ur: "آئی ڈی کاپی ہو گئی۔" },
  "toast.emailCopied": { en: "Email copied.", ur: "ای میل کاپی ہو گئی۔" },

  // New sidebar items - renamed/added alongside the accountant's split
  // "Incoming Deposits" vs "Deposits" pages, the GM's "Approved Users"
  // page, and HR's "Unverified Persons" page.
  "nav.incomingDeposits": { en: "Incoming Deposits", ur: "آنے والے ڈپازٹس" },
  "nav.approvedUsers": { en: "Approved Users", ur: "منظور شدہ صارفین" },
  "nav.unverifiedPersons": { en: "Unverified Persons", ur: "غیر تصدیق شدہ افراد" },
} as const;

export type TranslationKey = keyof typeof translations;
