# AniSkolar Features

AniSkolar is the scholarship portal we built for DLSU-D's Admissions and Scholarship Office (AdSO). Students use it to find and apply for scholarships, and once they're scholars, to renew and log their duty hours. The AdSO, the POLCA and Alumni offices, and the heads of duty offices each have their own side of the system.

It handles the SFAG (Student Financial Aid Grant), Entrance, EBPSP, POLCA and Alumni scholarships, the Academic Scholarship, and the scholarships of the members-only offices (SDO, ROTC, Vicissitude, Heraldo Filipino) and the student governments. Offices can add new ones.

It runs at https://www.aniskolar.com. The frontend is a React app made with Vite (on Vercel), and the backend is an Express API (on Render) with MongoDB Atlas as the database. Students and staff sign in with their Microsoft school accounts through Clerk. Uploaded files are stored in Azure Blob Storage, emails are sent through Azure so they arrive in Outlook, and announcements can be posted to the office's Facebook Page.

Setup instructions and the rules behind each feature are in HANDOFF.md.


## For students

### Account and profile

Before anything else, students read a Data Privacy Act (RA 10173) notice and agree to it: what's collected, why, who can see it, how long it's kept, their rights, and the University's Data Protection Officer. New students agree before filling in their profile, and existing ones on their next visit. The date and the version they agreed to are saved, and everyone is asked again if the notice changes. The notice is always readable at aniskolar.com/privacy, linked in the footer and the profile menu.

Students sign in with their school Microsoft account and fill out their profile once. The student number has to be 9 digits, and the first 4 digits are the year they entered (1990 or later).

The profile has their personal details, program, year level, GPA and family background (1st years don't enter a GPA). Programs come from the official DLSU-D list of 38 programs, and the college is filled in from the program. Every field is required except the telephone number and the name suffix (Jr., Sr., II and so on). 1st years can leave the GPA blank. A parent can be marked as deceased, which skips their contact number.

Sign-up has no "skip for now". The last step shows everything for review and asks the student to confirm that the details are correct. After that, their name, birth details, nationality, civil status and program are locked. To change them, the student sends a change request, which goes to the AdSO's Messages, and the AdSO edits the profile from the Scholars page. Year level, section, GPA, contact and family details stay editable. When the office verifies a student's details, they're marked as verified, and the student can ask for a correction if something is wrong.

### Finding a scholarship

- Explore shows every scholarship and checks the student's GPA and year level against the requirements. If they don't qualify, it shows a warning instead of hiding the scholarship.
- Scholarships can be compared side by side, with the benefits, application period and handling office at the top.
- Each scholarship has a page with its benefits, requirements, process and deadline. Cards use neutral colors, whatever the office.
- Some scholarships first ask a question. The EBPSP asks whether a parent or guardian works at DLSU-D or DLSMHSI. The members-only scholarships (Athletic, ROTC, Vicissitude, Heraldo Filipino) ask whether the student is already a member: a member is told the office adds them, and anyone else is invited to join ("Be a varsity player", "Be a member of Vicissitude" and so on).
- Scholarships with no application (the Academic Scholarship and the members-only ones) say "No application needed" and how scholars are chosen, instead of an Apply button.
- The GPA calculator uses the official DLSU-D grading table, checks grades against each scholarship's GPA rule, and suggests scholarships the student can apply for, only those open to their program. The result can be saved to the profile.
- Announcements from the office show up in a feed, including pinned posts and posts with images.

### Applying

SFAG, Entrance and EBPSP have online application forms. POLCA and Alumni have longer forms with several steps, and these save drafts automatically so students can finish them later.

Students upload their documents with a checklist of what's required. Each application gets a reference number like SFAG-2026-0001 and a timeline of its status. My Applications lists all of them with a status filter and the office's latest message. If the office asks for a revision, the student can fix it and resubmit.

Notifications are listed newest first, and "received" and "approved" are worded differently so they're not confused. Clicking one opens a short preview first (the status and the office's note), with a button to the application. My Applications shows a badge with how many need attention.

The system enforces a few of the office's rules:
- a student can only hold one internally funded scholarship at a time, the SFAG included. They can still apply for and be approved for several; if two are approved, they choose which one to keep
- new SFAG applications are only accepted in June and July
- POLCA takes 2 scholars per college and Alumni takes 2 for the whole campus

### After becoming a scholar

Once approved, Explore Grants in the sidebar is replaced by My Scholarship, and a Scholar badge shows which scholarship they hold. My Scholarship shows the grant percentage, approval date, reference number and what they need to keep it. If a student is approved for two scholarships, My Scholarship asks them to choose one. The other is marked "Declined by student", its slot opens, and the AdSO is told in Messages.

Scholars renew their scholarship every semester. For the 2nd semester they submit their grades only: their GPA, whether they had a failing grade, and a JPG of their Certified True Copy of Grades (TCG). For the 1st semester (a new school year) they also submit the scholarship's application requirements again. SFAG scholars can renew only after their office head has evaluated last semester's duty. Until then the renewal says what it's waiting for, though they can still say they're not continuing. If they're not continuing because of OJT, graduation or something else, they say so on the same form.

SFAG scholars also have a Duty Hours page:
- They log each duty after rendering it. Duty is only allowed Monday to Thursday from 8 to 6 and Friday from 8 to 5, it can't overlap the 12 to 1 lunch break, each duty has to be at least 1.5 hours, and times are picked in 30-minute steps (8:00, 8:30 and so on). These rules are checked when they save.
- The deadline is set by the AdSO for the whole semester. Scholars see it but can't change it.
- Their required hours depend on their grant percentage and year level. The page shows how many hours they've done, how many are left, and how many they need per week to finish on time.
- Each duty shows whether their office head has confirmed it, is still checking it, or flagged it with a note. A duty the head doesn't confirm or flag within 48 hours is removed, and the scholar is emailed. While the head is on leave, duties wait for their return instead, and the page says the head is away.
- Events set by the scholarship office or COSA count for duty hours: scholars sign the event's attendance sheet with their student number, and the hours are credited once the AdSO checks the sheet.

Students can also message the AdSO and the other offices directly. They can attach JPG, PNG or PDF files and link the message to one of their applications, and they get an email when the office replies. Enter sends the message (Shift+Enter for a new line), and a message can be deleted within 24 hours, which removes it for both sides.

Offices can turn on automatic replies: a welcome message for a student's first message, an away message outside office hours, and answers to common questions. The student sees the office's quick questions as buttons ("More questions" shows the rest), and a typed question that matches one gets its answer right away. Automatic replies always appear after the message they answer.


## For the AdSO

### Applications and scholars

The Applications page lists every application with tabs for each status, plus a search that also covers the scholarship name, and a college column. Opening one shows the form, the documents and the activity history. From there the AdSO can approve, reject or ask for a revision with a message to the student. On the SFAG form, students choose the grant they're applying for (100, 75, 50 or 25% tuition discount). When approving, the AdSO's grant field starts at that choice, and the AdSO can approve it as is or grant a different one. It can still be changed after approval. There are saved message templates for common replies. A document can be downloaded on its own, or all of them at once as a zip file.

The AdSO's own scholarships go through a three-step approval chain: the Scholarship Associate endorses, the Head recommends, and the Director approves (or sends it back a step). Scholars the AdSO adds by hand go through the same chain, starting at the role of whoever added them. Scholarships without an application skip the chain: for the Academic Scholarship, the AdSO uploads the Registrar's list (any file layout; the AdSO matches the columns in a preview) or adds one scholar at a time.

The Scholars page lists every scholar, can be filtered by scholarship, and shows each person's full history. The Students page lists every student with a profile. The AdSO can message a scholar, edit their profile (including locked details, when the student asks for a change), print, or download all of a scholar's files. Exporting to Excel opens a preview first, where the AdSO picks the scholarships and columns and sees the first rows. Export is also on the Renewals and Duty hours pages, and every table row highlights on hover. The zip has a folder named after the student, for example "Reyes, Maria S-documents". When a scholar graduates or stops, the office records it, and that frees up the slot.

### Renewals

The AdSO opens a renewal period for each scholarship and semester and sets the deadline, minimum GPA, and whether an evaluation from the office head is needed. A 2nd-semester renewal asks for the grades only; a 1st-semester renewal also asks for the scholarship's application requirements. The list shows every scholar who holds the scholarship, including those who haven't submitted yet.

A scholar who isn't renewed stops being a scholar: their scholarship ends, and with it renewals and duty hours.

Each submitted renewal is checked automatically against the GPA, failing grades, documents, last semester's duty hours and the evaluation, and marked Eligible, Waiting, Needs review or Not eligible, with the reasons listed. The ones that pass everything can be renewed together with one button. The rest are still decided one at a time.

The page also shows where each scholar did their duty, can email the office heads to remind them to evaluate, and can export a CSV or a zip of all the renewal documents.

### Duty hours

This page shows every SFAG scholar for the semester along with their hours, status and pace. The AdSO assigns each scholar an office. This can be done one at a time, for several scholars at once, or randomly based on how many slots each office has. When assigning an office, the AdSO can search the office list and see how many slots are used and who the head is.

The list marks scholars whose office head is on leave. The AdSO also sets the duty deadline for each semester, keeps the list of offices with their slots and heads, sets the required hours for each year level and grant percentage, and adds events that count for duty hours. For each event the AdSO prints a blank attendance sheet for scholars to sign. After the event, the AdSO uploads photos or scans of the signed sheet and, in a nearly full-screen view with zoom, ticks who attended beside it, or pastes the student numbers. Saving credits those scholars the event's hours, and unticking someone takes the credit away.

### Statistics and reports

There's a statistics page that breaks applications down by status, scholarship, office and school year, with an export where the AdSO chooses what to include. There's also an FSE report page that produces the office's FSE workbook.

### Messages and announcements

Messages holds every conversation with students and with duty offices, with attachments, unread counts and email alerts. The AdSO can pin a conversation to the top, archive it (it comes back when the student or office writes again), mark it as unread, or delete it from their inbox. These only change the AdSO's own inbox: the student keeps their copy, and the "Seen" receipts don't change.

Announcements can be saved as drafts, scheduled, pinned, or posted with images. They're also posted to the office's Facebook Page, and the AdSO can choose to email them to students. The email looks like the office's usual announcements and shows the photos in the message. It can go to everyone or to a chosen group, such as applicants or scholars of certain scholarships, students from certain colleges or year levels, or specific students.

### Scholarships and automation

The Scholarships page groups "Your scholarships" and "Other offices' scholarships". The AdSO can edit each scholarship's details, status and deadline, set which requirements apply using the requirements matrix, create new scholarships (with the description, benefits and application period students will see), and post an announcement when a scholarship opens or closes.

The Automation page has tasks the system can do on its own. Each one is off until the AdSO turns it on, and each can be previewed first to see who would get an email.
- Weekly reminders to SFAG scholars who are behind on duty hours
- Weekly reminders to office heads who have duties to confirm or scholars ready to evaluate
- Reminders before renewal and application deadlines, and to students who haven't fixed an application that needs revision

Emails are sent a few at a time to stay within the email service's limits. If one fails, it's tried again later, and the ones that still fail are listed on this page.


## For the other scholarship offices

Every office that offers a scholarship has its own accounts: POLCA, Alumni, the Sports Development Office, Vicissitude, ROTC, the USG, Heraldo Filipino, and the college student governments (CICS, CBAA, COEd, CCJE, CEAT, CTHM, COS). Students apply to all of them online through AniSkolar. Each office handles its own scholarships entirely: they open and close them, edit their details, create new ones, decide the applications, run their renewals, and record when a scholar graduates or stops. The AdSO sees only their approved scholars, read-only, and can't change those scholarships or decisions. Each office only sees its own applications, renewals and documents, and has its own message templates. The statistics page is for the AdSO only.

Offices with their own criteria get their own step in the application. The members-only scholarships have no applications. The Sports Development Office has no applications and no renewals. Coaches pick players from the varsity tryouts, and the SDO adds each one as a scholar with the matching coach's document (the evaluation and recommendation for incoming players, or the evaluation and endorsement for current members), the grant, and the SDO Director's approval. When a player leaves the team, the SDO records that they stopped. Vicissitude, the Heraldo Filipino and ROTC also add their members as scholars themselves, one at a time or by uploading their member list (up to 500 at once). Vicissitude asks for the board or staff position and duty hours, ROTC for the rank, the USG for its declarations, and the Heraldo Filipino for the position and published works. While reviewing, each office records what its decision rests on, and AniSkolar works out the result. That means the SDO's discount, Vicissitude's rating and discount, the ROTC amount by rank, the USG's verification and on-site schedule, and the Heraldo's points out of 20. Students never see this record. Each office posts its own announcements about its scholarships and can email those applicants or scholars. Application periods are picked from a calendar, and a scholarship closes on its own after the last day.

POLCA accepts 2 scholars per college and Alumni accepts 2 for the whole campus. Neither scholarship has renewals. When a scholar graduates or stops, recording it opens the slot for someone else.


## For duty office heads

Office heads sign in with the school email the AdSO has listed for their office. They don't need to register separately. The portal opens with three counts: duties to check, scholars ready to evaluate, and unread messages. It shows the scholars assigned to their office, grouped by semester, with each scholar's progress toward their required hours and every duty they logged. Heads confirm or flag each duty, or confirm all of them at once. Once an office has a head in the system, only confirmed duties count toward a scholar's hours.

A scholar can be evaluated once their hours for the semester are complete. At that moment the head gets an email, and the scholar moves to "Ready to evaluate" in the portal. The scholar is told too, by email, a notification and a note on their Duty Hours page, that their hours are done and their office head will evaluate them next. Once the head evaluates them, the scholar sees the evaluation on Duty Hours and on their renewal: the average and what it means, each rating, and the head's remarks. Heads fill out the 1 to 5 evaluation, which goes into the scholar's renewal for the next semester. They can message the AdSO directly, and post announcements that only the scholars assigned to their office see, by email too if they choose. They see only their own scholars. The AdSO sees every scholar.

A head who is on leave can say so in the portal, with an optional return date. Their scholars' duties then wait instead of being removed after 48 hours, and the 48 hours count again from their return.


## Other things worth knowing

- Office accounts can reset a forgotten password from the login page with a code sent by email. Students sign in with their DLSU-D Microsoft account and the Authenticator, so they have no AniSkolar password. Everyone has an Account security page: office accounts can change their password and turn on two-step verification with an authenticator app, and everyone can see the devices they're signed in on and sign any of them out.
- Notifications can't be cleared. "View all notifications" lists every one, read or unread.

- Each office can only see its own data. Uploaded files can only be opened by the student who owns them or by the office handling them, and the server always uses the signed-in account to identify the student.
- Messages containing explicit or offensive words, in English or Filipino, can't be sent. This includes words disguised with symbols, numbers or extra letters. The message box warns as you type, and the server rejects the message as well.
- Email alerts for new messages are sent first, ahead of reminders, and are retried if the email service is busy instead of being lost.
- Personal data is protected under the Data Privacy Act of 2012: files are in a private Azure container and only reach someone through the server's access checks, and error reports to Sentry have student details removed.
- After a new version is deployed, a browser still on the old one reloads itself once instead of showing an error.
- The browser's back and forward buttons work on every page, pages show a loading preview while data loads, and the layout works on phones.


## Still to do

These depend on other people:
- sending emails from the Scholarship Office's own address, which needs permission from DLSU-D IT
- accounts for COSA
- the complete 19-item evaluation form (AniSkolar has 15 of the items)

These haven't been built yet:
- a screen for the AdSO to verify student profiles
- closing renewal periods automatically at the deadline
- the other ideas listed in HANDOFF.md

Done since the October list: the move to production (aniskolar.com, Render Starter, MongoDB Atlas Flex), the Heraldo Filipino scholarship, an automated test suite (about 250 backend tests and Playwright end-to-end tests), and decision emails (offices can set them up on the Automation page).
