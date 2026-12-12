// Last edited: 2026-12-12  (step-by-step Daily Progress and camera words in Hindi / Marathi; 2026-12-11: Photo History, Replaced in Hindi / Marathi; 2026-12-02)
// 2026-11-28: English / Hindi labels of the app (choice kept on the phone)
// 2026-11-30: + Marathi
import { useSyncExternalStore } from "react";
import { getSetting, setSetting } from "./store";

const HI = {
	"Sites": "साइट", "My Sites": "मेरी साइट", "Approvals": "मंज़ूरी", "Sync": "सिंक", "Alerts": "सूचना",
	"Login": "लॉगिन", "Server": "सर्वर", "Email or User ID": "ईमेल / यूज़र आईडी", "Password": "पासवर्ड", "Logout": "लॉगआउट",
	"Late": "देरी", "On time": "समय पर", "Stage": "स्टेज", "Ageing": "दिन", "days": "दिन",
	"Daily Progress": "दैनिक प्रगति", "Today's DPR": "आज की DPR", "Add Daily Progress": "दैनिक प्रगति भरें",
	"Date": "तारीख", "Trenching & Ducting (m)": "ट्रेंचिंग और डक्टिंग (मीटर)", "Cable Blowing (m)": "केबल ब्लोइंग (मीटर)",
	"IBD (m)": "IBD (मीटर)", "Chambers": "चैंबर", "Chainage / Section": "चेनेज / सेक्शन", "Remarks": "टिप्पणी",
	"Photos": "फोटो", "Take Photo": "फोटो लें", "Save": "सेव करें", "Saved on phone. Will send when online.": "फोन में सेव हुआ। नेटवर्क आते ही भेजा जाएगा।",
	"Pending": "बाकी", "Approved": "मंज़ूर", "Rejected": "नामंज़ूर", "Approve": "मंज़ूर करें", "Reject": "नामंज़ूर करें",
	"Reason": "कारण", "Waiting to send": "भेजना बाकी", "Sync now": "अभी भेजें", "Retry": "फिर कोशिश", "Delete": "हटाएँ", "Edit": "बदलें",
	"Nothing waiting.": "कुछ बाकी नहीं।", "Offline": "ऑफलाइन", "Online": "ऑनलाइन", "Showing saved data": "पुराना सेव डेटा दिख रहा है",
	"Navigate": "रास्ता", "Job ID": "जॉब आईडी", "PO": "PO", "Route": "रूट", "Vendor": "वेंडर", "Length": "लंबाई",
	"T&D done": "T&D हुआ", "Blowing done": "ब्लोइंग हुई", "km": "कि.मी.",
	"Waiting for GPS…": "GPS का इंतज़ार…", "GPS": "GPS", "Close": "बंद करें", "Done": "हो गया",
	"Camera permission is needed.": "कैमरा की अनुमति चाहिए।", "Location permission is needed.": "लोकेशन की अनुमति चाहिए।", "Allow": "अनुमति दें",
	"Assign Vendor": "वेंडर दें", "Vendor Rate": "वेंडर रेट", "Send for Approval": "मंज़ूरी के लिए भेजें",
	"Extn Length (m)": "अतिरिक्त लंबाई (मी)", "Late sites": "देरी वाली साइट",
	"DPRs to approve": "मंज़ूरी के लिए DPR", "Vendor rates to send": "भेजने के लिए वेंडर रेट", "New sites for you": "आपकी नई साइट",
	"Accept": "स्वीकार", "No sites.": "कोई साइट नहीं।", "Nothing pending.": "कुछ बाकी नहीं।", "No alerts.": "कोई सूचना नहीं।",
	"Not released for execution yet": "अभी एक्सीक्यूशन रिलीज़ नहीं हुआ", "This DPR is approved and locked.": "यह DPR मंज़ूर है, बदला नहीं जा सकता।",
	"Back": "वापस", "Loading…": "लोड हो रहा है…", "At least one photo": "कम से कम एक फोटो", "Search": "खोजें", "Open PP": "खुले PP",
	"Select": "चुनें", "History": "पुरानी DPR", "Material at site": "साइट पर मटेरियल", "Received": "आया", "Used": "लगा", "Balance": "बाकी",
	"This user has no UG role (e.g. UG Vendor / UG Project Manager).": "इस यूज़र के पास कोई UG रोल नहीं है (जैसे UG Vendor / UG Project Manager)।",
	// 2026-11-30
	"Sites without vendor": "बिना वेंडर की साइट", "The vendor cannot be changed later.": "वेंडर बाद में बदला नहीं जा सकेगा।",
	"Cancel": "रद्द करें", "OK": "ठीक है", "Delete this entry?": "यह एंट्री हटाएँ?", "Today": "आज", "Yesterday": "कल",
	// 2026-11-30: new home / tabs / login
	"Home": "होम", "Hello": "नमस्ते", "Let's finish": "चलो पूरा करें", "today's work": "आज का काम", "Today's work": "आज का काम",
	"sites": "साइट", "sites on time": "साइट समय पर", "sites late": "साइट देरी में", "No site is late": "कोई साइट देरी में नहीं",
	"Fill today's progress with photos": "आज की प्रगति फोटो के साथ भरें", "All done for today": "आज का सब हो गया", "Add DPR": "DPR भरें",
	"Choose the site": "साइट चुनें", "No site is released for execution.": "कोई साइट एक्सीक्यूशन के लिए रिलीज़ नहीं है।",
	"Site work, photos and approvals": "साइट का काम, फोटो और मंज़ूरी",
	"Port photos": "पोर्ट फोटो", "Start port": "स्टार्ट पोर्ट", "End port": "एंड पोर्ट", "Retake": "फिर से लें",
	"At the start and at the end of today's work": "आज के काम की शुरुआत और अंत पर", "More photos": "और फोटो",
	"Photo missing": "फोटो नहीं है", "new": "नई",
	"Photo History": "फोटो हिस्ट्री", "Replaced": "बदली गई",  // 2026-12-11
	"Vendor Billing": "वेंडर बिलिंग", "Vendor Billing / Payment Request": "वेंडर बिलिंग / पेमेंट रिक्वेस्ट",
	"Raise Payment Request": "पेमेंट रिक्वेस्ट भेजें", "Raise Request": "रिक्वेस्ट भेजें", "Can request": "माँग सकते हैं",
	"Can request now": "अभी माँग सकते हैं", "Amount": "रकम", "Send": "भेजें", "Paid": "भुगतान हुआ", "Unpaid": "बाकी",
	"Total": "कुल", "Slabs": "स्लैब", "Eligible today": "आज तक योग्य", "Requested": "माँगा", "Payment Requests": "पेमेंट रिक्वेस्ट",
	"Request": "रिक्वेस्ट", "Net paid": "नेट भुगतान", "Paid on": "भुगतान तारीख",
	"No vendor commercial for this site yet.": "इस साइट का वेंडर कमर्शियल अभी नहीं बना।",
	"Finance must approve the vendor rate before payment requests.": "पेमेंट रिक्वेस्ट से पहले फाइनेंस को वेंडर रेट मंज़ूर करना होगा।",
	"Mobilisation": "मोबिलाइज़ेशन", "Cable Blowing": "केबल ब्लोइंग",
	"KMZ Map": "KMZ नक्शा", "Tower (End)": "टावर (अंत)", "Tapping (Start)": "टैपिंग (शुरुआत)", "Post-Survey": "सर्वे के बाद",
	"Survey Start": "सर्वे शुरू", "Survey End": "सर्वे अंत", "You are here": "आप यहाँ हैं", "Proposed route": "प्रस्तावित रूट",
	"Existing route": "मौजूदा रूट", "Post-Survey route": "सर्वे के बाद का रूट", "Survey": "सर्वे", "ROW stretches": "ROW हिस्से",
	"No KMZ attached to this site yet.": "इस साइट पर अभी KMZ नहीं लगा।",
	// 2026-11-30: survey screen
	"Survey Status": "सर्वे स्थिति", "Planned Date": "तय तारीख", "Actual Date": "असली तारीख",
	"Survey SPOC": "सर्वे SPOC", "Survey Length (m)": "सर्वे लंबाई (मी)", "Tapping Point": "टैपिंग पॉइंट",
	"Start (Tapping)": "शुरुआत (टैपिंग)", "End (Tower)": "अंत (टावर)", "I am here": "मैं यहाँ हूँ", "Latitude": "अक्षांश",
	"Longitude": "देशांतर", "Length Extension": "लंबाई बढ़ाना", "Recommended": "सिफारिश", "Not Required": "ज़रूरत नहीं",
	"Recommended Length (m)": "सिफारिश लंबाई (मी)", "Survey Authorities": "सर्वे अथॉरिटी",
	"Survey Photos": "सर्वे फोटो", "Survey Photos Received": "सर्वे फोटो मिले", "Yes": "हाँ", "No": "नहीं",
	"Fill Survey": "सर्वे भरें", "Edit Survey": "सर्वे बदलें", "View Survey": "सर्वे देखें", "PO length": "PO लंबाई",
	"You can only view this survey.": "आप यह सर्वे सिर्फ देख सकते हैं।", "Location permission needed": "लोकेशन की अनुमति चाहिए",
	"Enter the Survey Actual Date": "सर्वे की असली तारीख डालें", "Choose Length Extension": "लंबाई बढ़ाना चुनें",
	"Enter the Length Extension Reason": "लंबाई बढ़ाने का कारण डालें", "Survey Length": "सर्वे लंबाई",
	"Date must be YYYY-MM-DD": "तारीख YYYY-MM-DD में लिखें", // 2026-11-30
	// 2026-12-01: survey approval / SLD
	"KMZ Route": "KMZ रूट", "Survey Approval": "सर्वे मंज़ूरी", "Entered By": "किसने भरा", "Approved By": "किसने मंज़ूर किया", "Rejected By": "किसने नामंज़ूर किया",
	"SLD": "SLD", "SLD Prepared": "SLD बना", "No SLD file yet": "अभी SLD फाइल नहीं", "Change": "बदलें", "Upload SLD": "SLD लगाएँ",
	"Airtel Signature on SLD": "SLD पर Airtel साइन", "RKBG Signature on SLD": "SLD पर RKBG साइन", "Surveys to approve": "मंज़ूरी के लिए सर्वे", "Open": "खोलें",
	"Survey & SLD is saved permanently. Ask the COO to unlock it.": "सर्वे और SLD पक्का सेव हो चुका है। बदलने के लिए COO से अनलॉक करवाएँ।",
	// 2026-12-01: site sections
	"Sections": "सेक्शन", "PO & KMZ": "PO और KMZ", "Survey & SLD": "सर्वे और SLD", "CWIP / VLC / Job ID": "CWIP / VLC / जॉब आईडी",
	"ROW": "ROW", "Material": "मटेरियल", "Execution & DPR": "एक्सीक्यूशन और DPR", "FF1 / PP / ATC": "FF1 / PP / ATC",
	"Client Billing": "क्लाइंट बिलिंग", "View": "देखें", "Locked": "लॉक", "Saved": "सेव हो गया", "Upload": "लगाएँ",
	"Saved permanently. Ask the COO to unlock it.": "पक्का सेव हो चुका है। बदलने के लिए COO से अनलॉक करवाएँ।",
	"Sign in": "साइन इन", "Use your ERP login": "अपने ERP लॉगिन से", "Continue": "आगे बढ़ें", // 2026-12-01
	// 2026-12-01: field work (Word file)
	"My Work": "मेरा काम", "New assignments": "नई असाइनमेंट", "Active sites": "चालू साइट", "Pending actions": "बाकी काम",
	"UG Punch Point": "पंच पॉइंट", "UG Material Request": "मटेरियल रिक्वेस्ट", "ROW Application": "ROW एप्लीकेशन",
	"Field Work": "फील्ड का काम", "New": "नया", "Nothing here yet.": "अभी कुछ नहीं।", "Save first": "पहले सेव करें", "Add Row": "लाइन जोड़ें",
	"PM allocations to approve": "मंज़ूरी के लिए PM असाइनमेंट", "Surveys assigned to you": "आपको दिए गए सर्वे",
	"Open punch points": "खुले पंच पॉइंट", "Survey Assigned To": "सर्वे किसको दिया",
	// 2026-12-01: DPR correction, verification, deployment plan
	"Needs Correction": "सुधार चाहिए", "This DPR was rejected and cannot be changed.": "यह DPR नामंज़ूर हुई, अब बदली नहीं जा सकती।",
	"Deployment plans to approve": "मंज़ूरी के लिए डिप्लॉयमेंट प्लान", "Punch points to verify": "जाँच के लिए पंच पॉइंट",
	"Pending Verification": "जाँच बाकी", "Verified": "जाँच हो गई", "Returned": "वापस भेजा", "Verify": "जाँच ठीक", "Return": "वापस भेजें",
	"Send to COO": "COO को भेजें", "Deployment Plan & Management": "डिप्लॉयमेंट प्लान और मैनेजमेंट", "Send to Material Team": "मटेरियल टीम को भेजें",
	"Closed": "बंद", "Pending COO": "COO के पास", "With COO": "COO के पास",
	// 2026-12-02: save permanently
	"Save permanently?": "पक्का सेव करें?", "Save as Draft": "ड्राफ्ट सेव करें", "Save Permanently": "पक्का सेव करें",
	"After a permanent save nobody can change this section. Only the COO, Admin or MIS can unlock it.": "पक्का सेव करने के बाद यह सेक्शन कोई नहीं बदल सकेगा। सिर्फ COO, एडमिन या MIS ही अनलॉक कर सकते हैं।",
	"Saved permanently. Only the COO, Admin or MIS can unlock it.": "पक्का सेव हो चुका है। सिर्फ COO, एडमिन या MIS ही अनलॉक कर सकते हैं।",
	"Survey & SLD is saved permanently. Only the COO, Admin or MIS can unlock it.": "सर्वे और SLD पक्का सेव हो चुका है। सिर्फ COO, एडमिन या MIS ही अनलॉक कर सकते हैं।",
	"Unlock Section": "सेक्शन अनलॉक करें", "Unlocked": "अनलॉक हो गया",
	"DPRs to correct": "सुधारने वाली DPR", "PM remark": "PM की टिप्पणी", // 2026-12-02
	// 2026-12-02: decisions
	"Correct & Send Again": "सुधार कर फिर भेजें", "Rejected – correct and send again": "नामंज़ूर – सुधार कर फिर भेजें",
	"Correct it below and Save: it goes back to the PM for approval.": "नीचे सुधार करें और सेव करें: यह फिर PM के पास मंज़ूरी के लिए जाएगी।",
	"Correct the survey below and Save: it goes back for approval.": "नीचे सर्वे सुधारें और सेव करें: यह फिर मंज़ूरी के लिए जाएगा।",
	"Correct it below and send it again.": "नीचे सुधार करें और फिर भेजें।",
	"Correct the plan below, Save, then Send to COO again.": "नीचे प्लान सुधारें, सेव करें, फिर COO को भेजें।",
	"Pending Approval": "मंज़ूरी बाकी", "Material Request": "मटेरियल रिक्वेस्ट", "Punch Point": "पंच पॉइंट", "Deployment Plan": "डिप्लॉयमेंट प्लान",
	"This site opens after the assignment is approved. Accept it in My Work.": "असाइनमेंट मंज़ूर होने के बाद यह साइट खुलेगी। My Work में स्वीकार करें।", // 2026-12-02
	"Sun": "रवि", "Mon": "सोम", "Tue": "मंगल", "Wed": "बुध", "Thu": "गुरु", "Fri": "शुक्र", "Sat": "शनि",
	// 2026-12-12: step-by-step Daily Progress, camera
	"Start photo": "शुरू की फोटो",
	"Work done": "किया गया काम",
	"End photo": "आखिरी फोटो",
	"Check & Save": "जाँचें और सेव करें",
	"Check and Save": "जाँचें और सेव करें",
	"Take a photo where today's work STARTS": "जहाँ से आज का काम शुरू हुआ, वहाँ की फोटो लें",
	"Take a photo where today's work ENDS": "जहाँ आज का काम खत्म हुआ, वहाँ की फोटो लें",
	"How much work was done today?": "आज कितना काम हुआ?",
	"Leave 0 if not done": "नहीं हुआ तो 0 रहने दें",
	"metre": "मीटर",
	"More details (optional)": "और जानकारी (ज़रूरी नहीं)",
	"More photos (optional)": "और फोटो (ज़रूरी नहीं)",
	"Photo taken": "फोटो ले ली",
	"Tap to take again": "दोबारा लेने के लिए दबाएँ",
	"Taken": "ले ली",
	"Missing": "नहीं ली",
	"Next": "आगे",
	"Take the photo first": "पहले फोटो लें",
	"Step": "स्टेप",
	"Trenching & Ducting": "ट्रेंचिंग और डक्टिंग",
	"IBD": "IBD",
	"Correct it and Save: it goes back to the PM for approval.": "ठीक करके सेव करें: यह फिर PM के पास मंज़ूरी के लिए जाएगा।",
	"Finding your location… please wait": "आपकी लोकेशन ढूँढ रहे हैं… रुकिए",
	"Starting camera… please wait": "कैमरा चालू हो रहा है… रुकिए",
	"Ready: press the red button": "तैयार: लाल बटन दबाएँ",
	// 2026-12-12: simple step screens (survey, forms, sections)
	"Status": "स्थिति", "Permissions": "परमिशन", "Is the survey done?": "क्या सर्वे हो गया?", "Not done yet": "अभी नहीं हुआ", "Yes, survey done": "हाँ, सर्वे हो गया", "Stand at the point and press the button: the phone fills the location": "पॉइंट पर खड़े होकर बटन दबाएँ: फोन लोकेशन भर देगा", "Where does the route start and end?": "रूट कहाँ से शुरू और कहाँ खत्म होता है?", "START point (Tapping)": "शुरुआत पॉइंट (टैपिंग)", "END point (Tower)": "अंतिम पॉइंट (टावर)", "Finding location…": "लोकेशन ढूँढ रहे हैं…", "Take location again": "फिर से लोकेशन लें", "I am here – take location": "मैं यहाँ हूँ – लोकेशन लें", "No location yet": "अभी लोकेशन नहीं", "Hide": "छुपाएँ", "Type it by hand": "हाथ से लिखें", "The route is longer than the PO. Extra length needed?": "रूट PO से लंबा है। ज़्यादा लंबाई चाहिए?", "Yes, extra length needed": "हाँ, ज़्यादा लंबाई चाहिए", "No, not needed": "नहीं, ज़रूरत नहीं", "Recommended Length": "सुझाई गई लंबाई", "Tap every office whose permission is needed. Tap again to remove.": "जिस-जिस ऑफिस की परमिशन चाहिए उसे दबाएँ। हटाने के लिए फिर दबाएँ।", "Which permissions (ROW) are needed?": "कौन सी परमिशन (ROW) चाहिए?", "Take photos along the route. Location and time are added by themselves.": "रूट पर फोटो लें। लोकेशन और समय अपने आप जुड़ जाते हैं।", "Take survey photos": "सर्वे फोटो लें", "No photos yet": "अभी कोई फोटो नहीं", "Is the SLD ready?": "क्या SLD तैयार है?", "Yes, SLD ready": "हाँ, SLD तैयार", "Not yet": "अभी नहीं", "Not received": "नहीं मिला", "None": "कोई नहीं", "Part": "आंशिक", "Boxes with * must be filled": "* वाले बॉक्स भरना ज़रूरी है", "Fill the * boxes first": "पहले * वाले बॉक्स भरें", "Photos can be added after you Save": "सेव करने के बाद फोटो जोड़ सकते हैं",
};

// 2026-11-30: Marathi
const MR = {
	"Sites": "साइट", "My Sites": "माझ्या साइट", "Approvals": "मंजुरी", "Sync": "सिंक", "Alerts": "सूचना",
	"Login": "लॉगिन", "Server": "सर्व्हर", "Email or User ID": "ईमेल / यूजर आयडी", "Password": "पासवर्ड", "Logout": "लॉगआउट",
	"Late": "उशीर", "On time": "वेळेवर", "Stage": "टप्पा", "Ageing": "दिवस", "days": "दिवस",
	"Daily Progress": "दैनिक प्रगती", "Today's DPR": "आजचा DPR", "Add Daily Progress": "दैनिक प्रगती भरा",
	"Date": "तारीख", "Trenching & Ducting (m)": "ट्रेंचिंग आणि डक्टिंग (मीटर)", "Cable Blowing (m)": "केबल ब्लोइंग (मीटर)",
	"IBD (m)": "IBD (मीटर)", "Chambers": "चेंबर", "Chainage / Section": "चेनेज / सेक्शन", "Remarks": "शेरा",
	"Photos": "फोटो", "Take Photo": "फोटो काढा", "Save": "सेव्ह करा", "Saved on phone. Will send when online.": "फोनमध्ये सेव्ह झाले. नेटवर्क आल्यावर पाठवले जाईल.",
	"Pending": "बाकी", "Approved": "मंजूर", "Rejected": "नामंजूर", "Approve": "मंजूर करा", "Reject": "नामंजूर करा",
	"Reason": "कारण", "Waiting to send": "पाठवणे बाकी", "Sync now": "आता पाठवा", "Retry": "पुन्हा प्रयत्न", "Delete": "काढून टाका", "Edit": "बदला",
	"Nothing waiting.": "काही बाकी नाही.", "Offline": "ऑफलाइन", "Online": "ऑनलाइन", "Showing saved data": "जुना सेव्ह डेटा दिसत आहे",
	"Navigate": "रस्ता", "Job ID": "जॉब आयडी", "PO": "PO", "Route": "रूट", "Vendor": "वेंडर", "Length": "लांबी",
	"T&D done": "T&D झाले", "Blowing done": "ब्लोइंग झाले", "km": "कि.मी.",
	"Waiting for GPS…": "GPS ची वाट…", "GPS": "GPS", "Close": "बंद करा", "Done": "झाले",
	"Camera permission is needed.": "कॅमेराची परवानगी हवी.", "Location permission is needed.": "लोकेशनची परवानगी हवी.", "Allow": "परवानगी द्या",
	"Assign Vendor": "वेंडर द्या", "Vendor Rate": "वेंडर रेट", "Send for Approval": "मंजुरीसाठी पाठवा",
	"Extn Length (m)": "जादा लांबी (मी)", "Late sites": "उशीर झालेल्या साइट",
	"DPRs to approve": "मंजुरीसाठी DPR", "Vendor rates to send": "पाठवायचे वेंडर रेट", "New sites for you": "तुमच्या नवीन साइट",
	"Accept": "स्वीकारा", "No sites.": "साइट नाहीत.", "Nothing pending.": "काही बाकी नाही.", "No alerts.": "सूचना नाहीत.",
	"Not released for execution yet": "अजून एक्झिक्युशनसाठी रिलीज झाले नाही", "This DPR is approved and locked.": "हा DPR मंजूर आहे, बदलता येणार नाही.",
	"Back": "मागे", "Loading…": "लोड होत आहे…", "At least one photo": "किमान एक फोटो", "Search": "शोधा", "Open PP": "उघडे PP",
	"Select": "निवडा", "History": "जुने DPR", "Material at site": "साइटवरील मटेरियल", "Received": "आले", "Used": "वापरले", "Balance": "शिल्लक",
	"This user has no UG role (e.g. UG Vendor / UG Project Manager).": "या यूजरकडे कोणताही UG रोल नाही (उदा. UG Vendor / UG Project Manager).",
	"Sites without vendor": "वेंडर नसलेल्या साइट", "The vendor cannot be changed later.": "वेंडर नंतर बदलता येणार नाही.",
	"Cancel": "रद्द करा", "OK": "ठीक आहे", "Delete this entry?": "ही एंट्री काढायची?", "Today": "आज", "Yesterday": "काल",
	"Home": "होम", "Hello": "नमस्कार", "Let's finish": "चला पूर्ण करूया", "today's work": "आजचे काम", "Today's work": "आजचे काम",
	"sites": "साइट", "sites on time": "साइट वेळेवर", "sites late": "साइट उशिरा", "No site is late": "कोणतीही साइट उशिरा नाही",
	"Fill today's progress with photos": "आजची प्रगती फोटोसह भरा", "All done for today": "आजचे सर्व झाले", "Add DPR": "DPR भरा",
	"Choose the site": "साइट निवडा", "No site is released for execution.": "कोणतीही साइट एक्झिक्युशनसाठी रिलीज नाही.",
	"Site work, photos and approvals": "साइटचे काम, फोटो आणि मंजुरी",
	"Port photos": "पोर्ट फोटो", "Start port": "स्टार्ट पोर्ट", "End port": "एंड पोर्ट", "Retake": "पुन्हा काढा",
	"At the start and at the end of today's work": "आजच्या कामाच्या सुरुवातीला आणि शेवटी", "More photos": "अजून फोटो",
	"Photo missing": "फोटो नाही", "new": "नवीन",
	"Photo History": "फोटो इतिहास", "Replaced": "बदललेला",  // 2026-12-11
	"Vendor Billing": "वेंडर बिलिंग", "Vendor Billing / Payment Request": "वेंडर बिलिंग / पेमेंट रिक्वेस्ट",
	"Raise Payment Request": "पेमेंट रिक्वेस्ट पाठवा", "Raise Request": "रिक्वेस्ट पाठवा", "Can request": "मागू शकता",
	"Can request now": "आता मागू शकता", "Amount": "रक्कम", "Send": "पाठवा", "Paid": "पैसे दिले", "Unpaid": "बाकी",
	"Total": "एकूण", "Slabs": "स्लॅब", "Eligible today": "आजपर्यंत पात्र", "Requested": "मागितले", "Payment Requests": "पेमेंट रिक्वेस्ट",
	"Request": "रिक्वेस्ट", "Net paid": "नेट पेमेंट", "Paid on": "पेमेंट तारीख",
	"No vendor commercial for this site yet.": "या साइटचे वेंडर कमर्शियल अजून बनले नाही.",
	"Finance must approve the vendor rate before payment requests.": "पेमेंट रिक्वेस्टआधी फायनान्सने वेंडर रेट मंजूर करायला हवा.",
	"Mobilisation": "मोबिलायझेशन", "Cable Blowing": "केबल ब्लोइंग",
	"KMZ Map": "KMZ नकाशा", "Tower (End)": "टॉवर (शेवट)", "Tapping (Start)": "टॅपिंग (सुरुवात)", "Post-Survey": "सर्व्हेनंतर",
	"Survey Start": "सर्व्हे सुरुवात", "Survey End": "सर्व्हे शेवट", "You are here": "तुम्ही इथे आहात", "Proposed route": "प्रस्तावित रूट",
	"Existing route": "सध्याचा रूट", "Post-Survey route": "सर्व्हेनंतरचा रूट", "Survey": "सर्व्हे", "ROW stretches": "ROW भाग",
	"No KMZ attached to this site yet.": "या साइटवर अजून KMZ जोडलेले नाही.",
	"Survey Status": "सर्व्हे स्थिती", "Planned Date": "ठरलेली तारीख", "Actual Date": "प्रत्यक्ष तारीख",
	"Survey SPOC": "सर्व्हे SPOC", "Survey Length (m)": "सर्व्हे लांबी (मी)", "Tapping Point": "टॅपिंग पॉइंट",
	"Start (Tapping)": "सुरुवात (टॅपिंग)", "End (Tower)": "शेवट (टॉवर)", "I am here": "मी इथे आहे", "Latitude": "अक्षांश",
	"Longitude": "रेखांश", "Length Extension": "लांबी वाढवणे", "Recommended": "शिफारस", "Not Required": "गरज नाही",
	"Recommended Length (m)": "शिफारस लांबी (मी)", "Survey Authorities": "सर्व्हे अथॉरिटी",
	"Survey Photos": "सर्व्हे फोटो", "Survey Photos Received": "सर्व्हे फोटो मिळाले", "Yes": "हो", "No": "नाही",
	"Fill Survey": "सर्व्हे भरा", "Edit Survey": "सर्व्हे बदला", "View Survey": "सर्व्हे पहा", "PO length": "PO लांबी",
	"You can only view this survey.": "तुम्ही हा सर्व्हे फक्त पाहू शकता.", "Location permission needed": "लोकेशनची परवानगी हवी",
	"Enter the Survey Actual Date": "सर्व्हेची प्रत्यक्ष तारीख टाका", "Choose Length Extension": "लांबी वाढवणे निवडा",
	"Enter the Length Extension Reason": "लांबी वाढवण्याचे कारण टाका", "Survey Length": "सर्व्हे लांबी",
	"Date must be YYYY-MM-DD": "तारीख YYYY-MM-DD मध्ये लिहा",
	// 2026-12-01: survey approval / SLD
	"KMZ Route": "KMZ रूट", "Survey Approval": "सर्व्हे मंजुरी", "Entered By": "कोणी भरले", "Approved By": "कोणी मंजूर केले", "Rejected By": "कोणी नामंजूर केले",
	"SLD": "SLD", "SLD Prepared": "SLD बनले", "No SLD file yet": "अजून SLD फाइल नाही", "Change": "बदला", "Upload SLD": "SLD जोडा",
	"Airtel Signature on SLD": "SLD वर Airtel सही", "RKBG Signature on SLD": "SLD वर RKBG सही", "Surveys to approve": "मंजुरीसाठी सर्व्हे", "Open": "उघडा",
	"Survey & SLD is saved permanently. Ask the COO to unlock it.": "सर्व्हे आणि SLD कायमचे सेव्ह झाले आहे. बदलण्यासाठी COO कडून अनलॉक करा.",
	// 2026-12-01: site sections
	"Sections": "सेक्शन", "PO & KMZ": "PO आणि KMZ", "Survey & SLD": "सर्व्हे आणि SLD", "CWIP / VLC / Job ID": "CWIP / VLC / जॉब आयडी",
	"ROW": "ROW", "Material": "मटेरियल", "Execution & DPR": "एक्झिक्युशन आणि DPR", "FF1 / PP / ATC": "FF1 / PP / ATC",
	"Client Billing": "क्लायंट बिलिंग", "View": "पहा", "Locked": "लॉक", "Saved": "सेव्ह झाले", "Upload": "जोडा",
	"Saved permanently. Ask the COO to unlock it.": "कायमचे सेव्ह झाले आहे. बदलण्यासाठी COO कडून अनलॉक करा.",
	"Sign in": "साइन इन", "Use your ERP login": "तुमच्या ERP लॉगिनने", "Continue": "पुढे जा", // 2026-12-01
	// 2026-12-01: field work (Word file)
	"My Work": "माझे काम", "New assignments": "नवीन असाइनमेंट", "Active sites": "चालू साइट", "Pending actions": "बाकी कामे",
	"UG Punch Point": "पंच पॉइंट", "UG Material Request": "मटेरियल रिक्वेस्ट", "ROW Application": "ROW अर्ज",
	"Field Work": "फील्डचे काम", "New": "नवीन", "Nothing here yet.": "अजून काही नाही.", "Save first": "आधी सेव्ह करा", "Add Row": "ओळ जोडा",
	"PM allocations to approve": "मंजुरीसाठी PM असाइनमेंट", "Surveys assigned to you": "तुम्हाला दिलेले सर्व्हे",
	"Open punch points": "उघडे पंच पॉइंट", "Survey Assigned To": "सर्व्हे कोणाला दिला",
	// 2026-12-01: DPR correction, verification, deployment plan
	"Needs Correction": "दुरुस्ती हवी", "This DPR was rejected and cannot be changed.": "हा DPR नामंजूर झाला, आता बदलता येणार नाही.",
	"Deployment plans to approve": "मंजुरीसाठी डिप्लॉयमेंट प्लॅन", "Punch points to verify": "तपासणीसाठी पंच पॉइंट",
	"Pending Verification": "तपासणी बाकी", "Verified": "तपासले", "Returned": "परत पाठवले", "Verify": "तपासणी ठीक", "Return": "परत पाठवा",
	"Send to COO": "COO कडे पाठवा", "Deployment Plan & Management": "डिप्लॉयमेंट प्लॅन आणि मॅनेजमेंट", "Send to Material Team": "मटेरियल टीमला पाठवा",
	"Closed": "बंद", "Pending COO": "COO कडे", "With COO": "COO कडे",
	// 2026-12-02: save permanently
	"Save permanently?": "कायमचे सेव्ह करायचे?", "Save as Draft": "ड्राफ्ट सेव्ह करा", "Save Permanently": "कायमचे सेव्ह करा",
	"After a permanent save nobody can change this section. Only the COO, Admin or MIS can unlock it.": "कायमचे सेव्ह केल्यावर हा सेक्शन कोणीही बदलू शकणार नाही. फक्त COO, अॅडमिन किंवा MIS अनलॉक करू शकतात.",
	"Saved permanently. Only the COO, Admin or MIS can unlock it.": "कायमचे सेव्ह झाले आहे. फक्त COO, अॅडमिन किंवा MIS अनलॉक करू शकतात.",
	"Survey & SLD is saved permanently. Only the COO, Admin or MIS can unlock it.": "सर्व्हे आणि SLD कायमचे सेव्ह झाले आहे. फक्त COO, अॅडमिन किंवा MIS अनलॉक करू शकतात.",
	"Unlock Section": "सेक्शन अनलॉक करा", "Unlocked": "अनलॉक झाले",
	"DPRs to correct": "दुरुस्त करायचे DPR", "PM remark": "PM चा शेरा", // 2026-12-02
	// 2026-12-02: decisions
	"Correct & Send Again": "दुरुस्त करून पुन्हा पाठवा", "Rejected – correct and send again": "नामंजूर – दुरुस्त करून पुन्हा पाठवा",
	"Correct it below and Save: it goes back to the PM for approval.": "खाली दुरुस्त करा आणि सेव्ह करा: हे पुन्हा PM कडे मंजुरीसाठी जाईल.",
	"Correct the survey below and Save: it goes back for approval.": "खाली सर्व्हे दुरुस्त करा आणि सेव्ह करा: तो पुन्हा मंजुरीसाठी जाईल.",
	"Correct it below and send it again.": "खाली दुरुस्त करा आणि पुन्हा पाठवा.",
	"Correct the plan below, Save, then Send to COO again.": "खाली प्लॅन दुरुस्त करा, सेव्ह करा, मग पुन्हा COO कडे पाठवा.",
	"Pending Approval": "मंजुरी बाकी", "Material Request": "मटेरियल रिक्वेस्ट", "Punch Point": "पंच पॉइंट", "Deployment Plan": "डिप्लॉयमेंट प्लॅन",
	"This site opens after the assignment is approved. Accept it in My Work.": "असाइनमेंट मंजूर झाल्यावर ही साइट उघडेल. My Work मध्ये स्वीकारा.", // 2026-12-02
	"Sun": "रवि", "Mon": "सोम", "Tue": "मंगळ", "Wed": "बुध", "Thu": "गुरु", "Fri": "शुक्र", "Sat": "शनि",
	// 2026-12-12: step-by-step Daily Progress, camera
	"Start photo": "सुरुवातीचा फोटो",
	"Work done": "झालेले काम",
	"End photo": "शेवटचा फोटो",
	"Check & Save": "तपासा आणि सेव्ह करा",
	"Check and Save": "तपासा आणि सेव्ह करा",
	"Take a photo where today's work STARTS": "आजचे काम जिथे सुरू झाले तिथला फोटो घ्या",
	"Take a photo where today's work ENDS": "आजचे काम जिथे संपले तिथला फोटो घ्या",
	"How much work was done today?": "आज किती काम झाले?",
	"Leave 0 if not done": "झाले नसेल तर 0 ठेवा",
	"metre": "मीटर",
	"More details (optional)": "अधिक माहिती (गरजेचे नाही)",
	"More photos (optional)": "अधिक फोटो (गरजेचे नाही)",
	"Photo taken": "फोटो घेतला",
	"Tap to take again": "पुन्हा घेण्यासाठी दाबा",
	"Taken": "घेतला",
	"Missing": "घेतला नाही",
	"Next": "पुढे",
	"Take the photo first": "आधी फोटो घ्या",
	"Step": "टप्पा",
	"Trenching & Ducting": "ट्रेंचिंग आणि डक्टिंग",
	"IBD": "IBD",
	"Correct it and Save: it goes back to the PM for approval.": "दुरुस्त करून सेव्ह करा: हे पुन्हा PM कडे मंजुरीसाठी जाईल.",
	"Finding your location… please wait": "तुमचे लोकेशन शोधत आहोत… थांबा",
	"Starting camera… please wait": "कॅमेरा सुरू होत आहे… थांबा",
	"Ready: press the red button": "तयार: लाल बटण दाबा",
	// 2026-12-12: simple step screens (survey, forms, sections)
	"Status": "स्थिती", "Permissions": "परवानग्या", "Is the survey done?": "सर्वे झाला का?", "Not done yet": "अजून झाला नाही", "Yes, survey done": "हो, सर्वे झाला", "Stand at the point and press the button: the phone fills the location": "पॉइंटवर उभे राहून बटण दाबा: फोन लोकेशन भरेल", "Where does the route start and end?": "मार्ग कुठून सुरू आणि कुठे संपतो?", "START point (Tapping)": "सुरुवात पॉइंट (टॅपिंग)", "END point (Tower)": "शेवटचा पॉइंट (टॉवर)", "Finding location…": "लोकेशन शोधत आहे…", "Take location again": "पुन्हा लोकेशन घ्या", "I am here – take location": "मी इथे आहे – लोकेशन घ्या", "No location yet": "अजून लोकेशन नाही", "Hide": "लपवा", "Type it by hand": "हाताने लिहा", "The route is longer than the PO. Extra length needed?": "मार्ग PO पेक्षा लांब आहे. जास्त लांबी हवी का?", "Yes, extra length needed": "हो, जास्त लांबी हवी", "No, not needed": "नाही, गरज नाही", "Recommended Length": "सुचवलेली लांबी", "Tap every office whose permission is needed. Tap again to remove.": "ज्या ज्या ऑफिसची परवानगी हवी ते दाबा. काढण्यासाठी पुन्हा दाबा.", "Which permissions (ROW) are needed?": "कोणत्या परवानग्या (ROW) हव्या?", "Take photos along the route. Location and time are added by themselves.": "मार्गावर फोटो घ्या. लोकेशन आणि वेळ आपोआप जोडले जातात.", "Take survey photos": "सर्वे फोटो घ्या", "No photos yet": "अजून फोटो नाहीत", "Is the SLD ready?": "SLD तयार आहे का?", "Yes, SLD ready": "हो, SLD तयार", "Not yet": "अजून नाही", "Not received": "मिळाले नाही", "None": "काहीच नाही", "Part": "अंशतः", "Boxes with * must be filled": "* असलेले बॉक्स भरणे आवश्यक", "Fill the * boxes first": "आधी * असलेले बॉक्स भरा", "Photos can be added after you Save": "सेव्ह केल्यानंतर फोटो जोडता येतील",
};

// 2026-11-30: the languages, in the order the language button goes through them
export const LANGS = [
	{ code: "en", name: "English", short: "EN" },
	{ code: "hi", name: "हिंदी", short: "हि" },
	{ code: "mr", name: "मराठी", short: "म" },
];
const DICT = { hi: HI, mr: MR };
export const nextLang = () => LANGS[(LANGS.findIndex((l) => l.code === lang) + 1) % LANGS.length];

let lang = "en";
const subs = new Set();
getSetting("lang", "en").then((l) => { lang = l; subs.forEach((f) => f()); });

export function setLang(l) {
	lang = l;
	setSetting("lang", l);
	subs.forEach((f) => f());
}
export const getLang = () => lang;
export const t = (text) => (DICT[lang] && DICT[lang][text]) || text; // 2026-11-30: hi / mr / en
export function useLang() {
	return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => lang);
}
