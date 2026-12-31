// Fields follow the department's Google Forms. "?" at the end of a name means optional.
const f = (key, label, type = "text", extra = {}) => ({
  name: key.replace("?", ""), label, type, required: !key.endsWith("?"), ...extra
});
const pick = (key, label, options, extra) => f(key, label, "select", { options: options.split("|"), ...extra });
const file = (key, label, max = 1, extra = {}) => f(key, label, "file", { max, ...extra });

const now = new Date();
const currentAcademicStart = now.getFullYear() - (now.getMonth() < 6 ? 1 : 0);
const academicYears = Array.from(
  { length: Math.max(currentAcademicStart + 6 - 2024, 1) },
  (_, index) => `${2024 + index}-${2025 + index}`
);
const academicYear = f("academicYear", "Academic year", "select", { options: academicYears });
const year = pick("year", "Year", "Second Year|Third Year|Fourth Year");
const base = [academicYear, year];
const contact = [f("mobile", "Mobile no.", "tel"), f("email", "Email ID", "email")];
const dates = [f("startDate", "Start date", "date"), f("endDate", "End date", "date")];
const money = f("financialSupport?", "Financial support from institute (INR)", "number");
const award = [f("award?", "Award, if any"), f("prizeMoney?", "Award prize money (INR)", "number")];
const remarks = f("remarks?", "Remarks", "textarea");
const teamType = pick("activityMode", "Team / Individual", "Team|Individual");
const role = pick("participation", "Participant / Organiser", "Participant|Organiser");
const zonal = pick("level", "Level", "International|National|State|Zonal|University");
const photos = (max) => file("geoPhotos", "Geo-tagged photos", max);
const certificate = (max) => file("certificate", "Certificate", max);

export const achievementCategories = {
  internship: { label: "Internship", fields: [...base, ...contact,
    f("title", "Title of internship"), f("description", "Short description of work done", "textarea"),
    f("company", "Company / institute / organisation"), pick("internshipType", "Internship type", "Inhouse|Industry|NGO"),
    f("website", "Company website", "url"), f("address?", "Company address", "textarea"),
    f("duration", "Duration (months)", "number"), ...dates, pick("mode", "Mode", "Online|Offline"),
    f("stipend?", "Stipend (Rs. per month)", "number"), f("internalMentor", "Internal mentor name"),
    f("externalMentor", "External mentor name"), f("mentorEmail?", "External mentor email", "email"),
    f("mentorMobile", "External mentor mobile", "tel"),
    file("certificate", "Completion certificate / mail (PDF only)", 5, { pdfOnly: true }),
    file("ppoOffer?", "PPO offer, if any"), file("report?", "Internship report"), remarks] },
  journal: { label: "Journal publication", fields: [...base,
    f("title", "Title"), f("paperType", "Type (Research / Review)"),
    pick("level", "Level", "International|National|State"),
    pick("indexed", "Indexed", "SCI|SCOPUS|Web of Science|UGC|IEEE|Others"),
    f("date", "Date", "date"), f("authorName", "Author name"),
    pick("authorRole?", "Role", "First Author|Second Author|Third Author"),
    f("publisher", "Publisher"), f("coAuthors?", "Co-author(s)"), f("journalName", "Journal name"),
    f("issn", "ISSN"), f("volume", "Volume"), f("pages?", "Page numbers"), f("issue", "Issue"),
    f("publicationYear", "Year of publication", "number"), f("doi", "DOI"), money,
    f("journalWebsite", "Journal website", "url"), f("articleLink", "Link to article / abstract", "url"),
    ...award, file("awardCertificate?", "Award certificate", 10)] },
  conference: { label: "Conference publication", fields: [...base,
    f("title", "Title of paper"), f("proceedings?", "Title of conference proceedings"),
    f("conference", "Name of conference"), pick("level", "Level", "International|National|State"),
    f("date", "Date of conference", "date"), f("venue", "Venue and organiser"),
    f("publicationYear", "Year of publication", "number"), f("isbn?", "ISSN / ISBN of proceedings"),
    f("doi", "DOI"), money, pick("presented", "Presented", "Yes|No"), ...award,
    file("paper", "Conference paper"), file("awardCertificate?", "Award certificate", 10)] },
  course: { label: "Certificate / course", fields: [...base, ...contact,
    f("title", "Certificate / course title"), f("organiser", "Organised by (Institute / NPTEL / Coursera etc.)"),
    pick("mode", "Mode", "Online|Offline"), f("duration", "Duration in hours / days"), ...dates,
    money, ...award, certificate(1)] },
  sports: { label: "Sports", fields: [...base, ...contact,
    role, f("eventName", "Sports / activity / event"), f("subEvent", "Sub-event"), f("sportsType", "Sports type"),
    f("activityType?", "Activity type"), f("organiser?", "Organiser (institute or sports body)"),
    pick("level", "Level", "International|National|State|Other"), f("place", "Place of event"), ...dates,
    money, ...award, photos(10), certificate(10)] },
  cultural: { label: "Cultural", fields: [...base,
    role, f("eventName", "Cultural event"), f("subEvent", "Sub-event"), f("eventType", "Type of event"),
    teamType, zonal, f("place", "Place of event"), ...dates, money, ...award, remarks,
    photos(10), certificate(10)] },
  extension: { label: "Extension activity", fields: [...base,
    f("activity", "Extension activity"), f("subActivity", "Sub-activity"),
    pick("organisedBy", "Organised by", "NSS|NCC|Red Cross|YRC|NGO"), f("place", "Place of activity"),
    f("organiser", "Organiser (institute / body)"), ...dates, money, remarks, photos(1), certificate(1)] },
  technical: { label: "Technical events (IEEE, ACM)", fields: [...base,
    role, pick("memberOf", "Member of", "IEEE|ACM|CSI"), pick("eventBody", "Technical event", "IEEE|ACM|CSI|INC"),
    f("subEvent", "Sub-event"), teamType, f("individualRole", "Role of individual"),
    f("organiser", "Organiser (institute / company / govt.)"),
    pick("level", "Level", "International|National|State|University"), pick("mode", "Mode", "Online|Offline"),
    f("place", "Place of event"), ...dates,
    { ...money, required: true }, f("award", "Award (write NA if none)"),
    f("prizeMoney", "Award prize money (0 if none)", "number"), remarks, photos(1), certificate(1)] },
  higherStudies: { label: "Higher studies", fields: [academicYear,
    f("placementStatus", "Placement status"), f("institute", "University / college"),
    f("studyYear", "Higher studies year"), file("proof", "Proof")] },
  hackathon: { label: "Hackathon", fields: [...base,
    role, f("eventName", "Name of event"), teamType, zonal, f("place", "Place of event"), ...dates,
    money, ...award, remarks, photos(1), certificate(1)] },
  club: { label: "Contribution in clubs", fields: [...base,
    pick("organised", "Did you organise any college / club events?", "Yes|No"),
    f("eventCount", "How many events did you help organise?", "number", { showIf: ["organised", "Yes"] }),
    f("clubs", "Clubs / events contributed to", "checkboxes", { showIf: ["organised", "Yes"],
      options: "PASC|PCSB|PISB|MUN|EDC|TedX|Debsoc|Pictoreal|NSS|Art Circle|Elevate|Addiction|PDA|Other".split("|") }),
    f("otherClub?", "If Other, which?", "text", { showIf: ["organised", "Yes"] }),
    pick("position", "Position", "As a Head|As a Volunteer|Both", { showIf: ["organised", "Yes"] }),
    f("subEvents", "Sub-events you helped organise", "textarea", { showIf: ["organised", "Yes"] }),
    f("work", "Your work in these events and positions", "textarea", { showIf: ["organised", "Yes"] }),
    file("organiserCertificate?", "Certificate for organising", 1, { showIf: ["organised", "Yes"] }),
    pick("participated", "Did you participate in any events?", "Yes|No"),
    f("results", "Events, results and your work", "textarea", { showIf: ["participated", "Yes"] }),
    file("participantCertificate?", "Certificate for participating", 1, { showIf: ["participated", "Yes"] })] }
};

// files is req.files from multer: { fieldName: [file, ...] }
export function validateSubmission(category, input = {}, files = {}) {
  if (!Object.hasOwn(achievementCategories, category)) return { error: "Choose a valid category." };
  const { fields } = achievementCategories[category];
  const details = {};
  const accepted = [];

  for (const field of fields) {
    if (field.showIf && input[field.showIf[0]] !== field.showIf[1]) continue;

    if (field.type === "file") {
      const list = files[field.name] || [];
      if (!list.length && field.required) return { error: `${field.label} is required.` };
      if (list.length > field.max) return { error: `${field.label}: up to ${field.max} file(s).` };
      if (field.pdfOnly && list.some((item) => item.mimetype !== "application/pdf")) {
        return { error: `${field.label}: PDF only.` };
      }
      accepted.push(...list);
      continue;
    }

    const values = [input[field.name] ?? ""].flat().map((v) => String(v).trim()).filter(Boolean);
    if (!values.length) {
      if (field.required) return { error: `${field.label} is required.` };
      continue;
    }
    const value = values.join(", ");
    const bad =
      value.length > 2000 ||
      (field.type !== "checkboxes" && values.length > 1) ||
      (field.options && !values.every((v) => field.options.includes(v))) ||
      (field.type === "date" && Number.isNaN(Date.parse(value))) ||
      (field.type === "number" && !(Number(value) >= 0)) ||
      (field.type === "url" && !/^https?:\/\/\S+$/i.test(value)) ||
      (field.type === "email" && !/^\S+@\S+\.\S+$/.test(value)) ||
      (field.type === "tel" && !/^\+?\d{10,13}$/.test(value));
    if (bad) return { error: `${field.label} is not valid.` };
    details[field.name] = value;
  }

  if (details.startDate && details.endDate && details.endDate < details.startDate) {
    return { error: "End date cannot be before start date." };
  }
  return { details, accepted };
}
