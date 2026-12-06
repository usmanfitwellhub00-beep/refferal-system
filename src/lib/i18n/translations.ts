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

  // Member/GM combined dashboard (src/app/dashboard/page.tsx) + the Sale
  // Manager's split tabs (tree/overview/links/network/approved-users) and
  // the small shared cards they all render (LoginCodeCard,
  // StepProgressCard, ReferralLinkCard, RequestSmPromotionCard,
  // AddPrepaidMemberDialog, SmTopupDialog) - this is the "main section
  // content" that previously stayed English even after switching to Urdu
  // (only the chrome/header was wired up before). Also covers the public
  // /login screen, which previously never read the locale at all.
  "common.howThisPageWorks": { en: "How this page works", ur: "یہ صفحہ کیسے کام کرتا ہے" },
  "common.close": { en: "Close", ur: "بند کریں" },
  "common.copy": { en: "Copy", ur: "کاپی کریں" },
  "common.copied": { en: "Copied", ur: "کاپی ہو گئی" },
  "common.submit": { en: "Submit", ur: "جمع کروائیں" },

  "dashboard.welcomeName": { en: "Welcome", ur: "خوش آمدید" },
  "dashboard.memberSubtitle": {
    en: "Share your left and right wing links to grow your team.",
    ur: "اپنی ٹیم بڑھانے کے لیے اپنے بائیں اور دائیں ونگ لنکس شیئر کریں۔",
  },
  "dashboard.gmSubtitle": {
    en: "Your balances and progress - see the Referral Links and Network tabs for the rest.",
    ur: "آپ کا بیلنس اور پیش رفت - باقی کے لیے ریفرل لنکس اور نیٹ ورک ٹیبز دیکھیں۔",
  },
  "dashboard.guideBalanceNote": {
    en: "Your balances update automatically as commissions are earned - see src/lib/commission.ts for how each payout is calculated.",
    ur: "کمیشن کمانے پر آپ کا بیلنس خود بخود اپ ڈیٹ ہو جاتا ہے - ہر ادائیگی کیسے شمار ہوتی ہے یہ دیکھنے کے لیے src/lib/commission.ts ملاحظہ کریں۔",
  },
  "dashboard.guideGmTabs": {
    en: "As the GM, your referral links and the complete network tree now live in their own tabs (left on desktop, bottom on mobile) so this page stays quick to scan.",
    ur: "بطور GM، آپ کے ریفرل لنکس اور مکمل نیٹ ورک ٹری اب اپنے الگ ٹیبز میں موجود ہیں (ڈیسک ٹاپ پر بائیں جانب، موبائل پر نیچے) تاکہ یہ صفحہ جلدی دیکھا جا سکے۔",
  },
  "dashboard.guideMemberLinks": {
    en: "Share the left/right links below to place new members under you - each link can only be used once.",
    ur: "نئے ممبران کو اپنے نیچے شامل کرنے کے لیے نیچے دیے گئے بائیں/دائیں لنکس شیئر کریں - ہر لنک صرف ایک بار استعمال ہو سکتا ہے۔",
  },
  "dashboard.guideSmSeats": {
    en: "Add prepaid members directly with your paid seats, or top up for more seats any time.",
    ur: "اپنی ادا شدہ سیٹوں سے براہ راست پری پیڈ ممبران شامل کریں، یا کسی بھی وقت مزید سیٹوں کے لیے ٹاپ اپ کریں۔",
  },
  "dashboard.mainBalance": { en: "Main balance", ur: "مرکزی بیلنس" },
  "dashboard.withdrawable": { en: "Withdrawable", ur: "نکلوانے کے قابل" },
  "dashboard.totalEarned": { en: "Total earned", ur: "کل کمائی" },
  "dashboard.yourPicks": { en: "Your left and right picks", ur: "آپ کے بائیں اور دائیں انتخاب" },
  "dashboard.noPicksYet": {
    en: "You haven't placed anyone yet - share your left and right links below.",
    ur: "آپ نے ابھی تک کسی کو شامل نہیں کیا - نیچے اپنے بائیں اور دائیں لنکس شیئر کریں۔",
  },
  "dashboard.picksHint": {
    en: "The member you placed on each wing - not anyone further down their own team.",
    ur: "وہ ممبر جو آپ نے ہر ونگ پر شامل کیا - ان کی اپنی ٹیم میں آگے کوئی نہیں۔",
  },
  "dashboard.overviewTitle": { en: "Overview", ur: "جائزہ" },
  "dashboard.overviewSubtitle": {
    en: "Your balances and seats - see the Network tab for your full hierarchy.",
    ur: "آپ کا بیلنس اور سیٹیں - اپنی مکمل درجہ بندی کے لیے نیٹ ورک ٹیب دیکھیں۔",
  },

  "steps.yourNetworkSteps": { en: "Your network steps", ur: "آپ کے نیٹ ورک مراحل" },
  "steps.allStepsComplete": { en: "All 16 steps complete", ur: "تمام 16 مراحل مکمل" },
  "steps.step": { en: "Step", ur: "مرحلہ" },
  "steps.inProgress": { en: "in progress", ur: "جاری ہے" },
  "steps.left": { en: "left", ur: "بائیں" },
  "steps.right": { en: "right", ur: "دائیں" },

  "loginCode.title": { en: "Your login code", ur: "آپ کا لاگ ان کوڈ" },
  "loginCode.description": {
    en: "Use this code to sign in from now on - it works in place of a password.",
    ur: "اب سے سائن ان کرنے کے لیے یہ کوڈ استعمال کریں - یہ پاس ورڈ کی جگہ کام کرتا ہے۔",
  },
  "loginCode.copyAria": { en: "Copy login code", ur: "لاگ ان کوڈ کاپی کریں" },
  "loginCode.copiedToast": { en: "Login code copied.", ur: "لاگ ان کوڈ کاپی ہو گیا۔" },

  "links.pageTitle": { en: "Referral Links", ur: "ریفرل لنکس" },
  "links.leftWingLink": { en: "Left wing link", ur: "بائیں ونگ لنک" },
  "links.rightWingLink": { en: "Right wing link", ur: "دائیں ونگ لنک" },
  "links.notGeneratedYet": { en: "Not generated yet.", ur: "ابھی تک تیار نہیں ہوا۔" },
  "links.left": { en: "Left", ur: "بائیں" },
  "links.right": { en: "Right", ur: "دائیں" },
  "links.wing": { en: "wing", ur: "ونگ" },
  "links.used": { en: "Used", ur: "استعمال شدہ" },
  "links.expired": { en: "Expired", ur: "میعاد ختم" },
  "links.usesSuffix": { en: "used", ur: "استعمال ہوا" },
  "links.regenerating": { en: "Regenerating...", ur: "دوبارہ تیار ہو رہا ہے..." },
  "links.regenerateLink": { en: "Regenerate link", ur: "لنک دوبارہ بنائیں" },
  "links.copiedExclaim": { en: "Copied!", ur: "کاپی ہو گیا!" },
  "links.copyLink": { en: "Copy link", ur: "لنک کاپی کریں" },

  "smPromotion.pending": {
    en: "Sale Manager request pending admin review",
    ur: "سیلز مینیجر کی درخواست ایڈمن کے جائزے کے منتظر ہے",
  },
  "smPromotion.requesting": { en: "Requesting...", ur: "درخواست بھیجی جا رہی ہے..." },
  "smPromotion.requestButton": {
    en: "Request promotion to Sale Manager",
    ur: "سیلز مینیجر بننے کی درخواست دیں",
  },
  "smPromotion.requestSentToast": { en: "Request sent.", ur: "درخواست بھیج دی گئی۔" },

  "network.yourNetwork": { en: "Your network", ur: "آپ کا نیٹ ورک" },
  "network.allLevelsSm": {
    en: "Everyone under you, through every level.",
    ur: "ہر سطح پر، آپ کے نیچے موجود ہر فرد۔",
  },
  "network.allLevelsGm": {
    en: "Everyone under you, through every level - your own team only.",
    ur: "ہر سطح پر، آپ کے نیچے موجود ہر فرد - صرف آپ کی اپنی ٹیم۔",
  },
  "network.emptySmHint": {
    en: "No one has been placed in your network yet - add a prepaid member or share your links from the Overview tab.",
    ur: "ابھی تک آپ کے نیٹ ورک میں کوئی شامل نہیں ہوا - جائزہ ٹیب سے پری پیڈ ممبر شامل کریں یا اپنے لنکس شیئر کریں۔",
  },
  "network.emptyShort": {
    en: "No one has been placed in your network yet.",
    ur: "ابھی تک آپ کے نیٹ ورک میں کوئی شامل نہیں ہوا۔",
  },

  "approvedUsers.title": { en: "Approved Users", ur: "منظور شدہ صارفین" },
  "approvedUsers.subtitle": {
    en: "Everyone whose payment has been approved - send them their login details on WhatsApp once, or again any time.",
    ur: "ہر وہ فرد جس کی ادائیگی منظور ہو چکی ہے - انہیں واٹس ایپ پر ان کی لاگ ان تفصیلات ایک بار، یا دوبارہ کسی بھی وقت بھیجیں۔",
  },
  "approvedUsers.colCode": { en: "Referral Code", ur: "ریفرل کوڈ" },
  "approvedUsers.colName": { en: "Person Name", ur: "فرد کا نام" },
  "approvedUsers.colWhatsapp": { en: "WhatsApp Number", ur: "واٹس ایپ نمبر" },
  "approvedUsers.colAction": { en: "Action", ur: "عمل" },
  "approvedUsers.sendWhatsapp": { en: "Send WhatsApp", ur: "واٹس ایپ بھیجیں" },
  "approvedUsers.none": { en: "No approved members yet.", ur: "ابھی تک کوئی منظور شدہ ممبر نہیں۔" },

  "addMember.triggerButton": { en: "Add member", ur: "ممبر شامل کریں" },
  "addMember.seatSingular": { en: "seat left", ur: "سیٹ باقی" },
  "addMember.seatPlural": { en: "seats left", ur: "سیٹیں باقی" },
  "addMember.modalTitle": { en: "Add a prepaid member", ur: "پری پیڈ ممبر شامل کریں" },
  "addMember.noLinkNeeded": {
    en: "No link or payment needed from them - this uses one of your",
    ur: "ان سے کسی لنک یا ادائیگی کی ضرورت نہیں - یہ آپ کی",
  },
  "addMember.remainingSeats": {
    en: "remaining seats.",
    ur: "باقی سیٹوں میں سے ایک استعمال کرتا ہے۔",
  },
  "addMember.fullName": { en: "Full name", ur: "مکمل نام" },
  "addMember.cnic": { en: "CNIC", ur: "شناختی کارڈ" },
  "addMember.phone": { en: "Phone", ur: "فون" },
  "addMember.placeUnder": { en: "Place under", ur: "کس کے نیچے شامل کریں" },
  "addMember.selectWing": { en: "Select an open wing", ur: "ایک خالی ونگ منتخب کریں" },
  "addMember.addedToast": {
    en: "Member added - login code below.",
    ur: "ممبر شامل ہو گیا - لاگ ان کوڈ نیچے ہے۔",
  },
  "addMember.adding": { en: "Adding...", ur: "شامل کیا جا رہا ہے..." },

  "topup.addMoreSeats": { en: "Add more seats", ur: "مزید سیٹیں شامل کریں" },
  "topup.youreOnStep": { en: "You're on step", ur: "آپ مرحلہ" },
  "topup.of16": { en: "of 16", ur: "16 میں سے" },
  "topup.perNewMember": {
    en: "per new member, no link or payment needed from them.",
    ur: "فی نیا ممبر، ان سے کسی لنک یا ادائیگی کی ضرورت نہیں۔",
  },
  "topup.minimumHereIsRs": { en: "The minimum here is Rs", ur: "یہاں کم از کم رقم روپے" },
  "topup.oneNewSeatNote": {
    en: "(1 new seat - your own first seat was already counted when you became a Sale Manager).",
    ur: "ہے (1 نئی سیٹ - آپ کی اپنی پہلی سیٹ اس وقت شمار ہو چکی تھی جب آپ سیلز مینیجر بنے تھے)۔",
  },
  "topup.paymentMethod": { en: "Payment method", ur: "ادائیگی کا طریقہ" },
  "topup.selectMethod": { en: "Select a method", ur: "ایک طریقہ منتخب کریں" },
  "topup.amount": { en: "Amount", ur: "رقم" },
  "topup.grantsPrefix": { en: "Grants", ur: "ملیں گی" },
  "topup.extraSeatsSuffix": {
    en: "extra seat(s) once approved.",
    ur: "اضافی سیٹ(یں) منظوری کے بعد۔",
  },
  "topup.accountTitle": { en: "Account title", ur: "اکاؤنٹ ٹائٹل" },
  "topup.accountNumber": { en: "Account number", ur: "اکاؤنٹ نمبر" },
  "topup.trxId": { en: "Transaction / Till ID", ur: "ٹرانزیکشن / ٹل آئی ڈی" },
  "topup.receipt": { en: "Receipt / screenshot", ur: "رسید / اسکرین شاٹ" },
  "topup.submitting": { en: "Submitting...", ur: "جمع کروایا جا رہا ہے..." },

  // Login screen - previously always English with no language switch at
  // all (see LoginScreen.tsx/LoginForm.tsx/LoginBanner.tsx); now reads the
  // same portal-wide locale toggle, with its own LanguageToggle since
  // it's the one screen reached before anyone is signed in.
  "login.referralPortal": { en: "Referral Portal", ur: "ریفرل پورٹل" },
  "login.welcomeBack": { en: "Welcome back", ur: "خوش آمدید" },
  "login.memberTitle": { en: "Sign in with your code", ur: "اپنے کوڈ سے سائن ان کریں" },
  "login.employeeTitle": { en: "Employee sign in", ur: "ملازم سائن ان" },
  "login.memberHint": {
    en: "Enter the login code you received after your account was activated.",
    ur: "اپنا اکاؤنٹ فعال ہونے کے بعد ملنے والا لاگ ان کوڈ درج کریں۔",
  },
  "login.employeeHint": {
    en: "Admins, accountants and other staff sign in here.",
    ur: "ایڈمنز، اکاؤنٹنٹس اور دیگر عملہ یہاں سائن ان کریں۔",
  },
  "login.idleNotice": {
    en: "You were signed out after a period of inactivity. Please sign in again.",
    ur: "غیر فعالیت کے ایک عرصے کے بعد آپ کو سائن آؤٹ کر دیا گیا تھا۔ براہ کرم دوبارہ سائن ان کریں۔",
  },
  "login.emailOrPhone": { en: "Email or phone", ur: "ای میل یا فون" },
  "login.emailOrPhonePlaceholder": { en: "Email or phone number", ur: "ای میل یا فون نمبر" },
  "login.password": { en: "Password", ur: "پاس ورڈ" },
  "login.signingIn": { en: "Signing in...", ur: "سائن ان ہو رہا ہے..." },
  "login.signIn": { en: "Sign in", ur: "سائن ان کریں" },
  "login.backToMember": { en: "Back to member login", ur: "ممبر لاگ ان پر واپس جائیں" },
  "login.employeeLogin": { en: "Employee login", ur: "ملازم لاگ ان" },
} as const;

export type TranslationKey = keyof typeof translations;
