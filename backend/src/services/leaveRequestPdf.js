import PDFDocument from "pdfkit";

const formatDate = (value) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata"
  });

// Edit this function to match your college's format.
function buildLeaveRequestPdf({ request, student, faculty, proofFiles }) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: "A4", margin: 60 });
    const chunks = [];

    doc.on("data", (chunk) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);

    doc.font("Helvetica-Bold").fontSize(16).text("LEAVE APPLICATION", { align: "center" });
    doc.moveDown(1.5);

    doc.font("Helvetica").fontSize(11);
    doc.text(`Date: ${formatDate(new Date())}`, { align: "right" });
    doc.text(`Reference: ${request._id}`, { align: "right" });
    doc.moveDown();

    doc.text("To,");
    doc.text(faculty.name || "Faculty Member");
    if (faculty.department) doc.text(faculty.department);
    doc.moveDown();

    doc.font("Helvetica-Bold").text("Subject: Application for leave");
    doc.moveDown();

    doc.font("Helvetica").text("Respected Sir/Madam,");
    doc.moveDown(0.5);
    doc.text(
      `I request leave from ${formatDate(request.startDate)} to ` +
        `${formatDate(request.endDate)} for the following reason:`
    );
    doc.moveDown(0.5);
    doc.text(request.reason, { align: "justify" });
    doc.moveDown();

    if (proofFiles.length) {
      doc.font("Helvetica-Bold").text("Enclosures:");
      doc.font("Helvetica");
      proofFiles.forEach((file, i) => doc.text(`${i + 1}. ${file.fileName}`));
      doc.moveDown();
    }

    doc.text("Yours faithfully,");
    doc.moveDown(2);
    doc.text(student.name || "Student");
    if (student.rollNumber) doc.text(`Roll No: ${student.rollNumber}`);
    if (student.department) doc.text(`Department: ${student.department}`);

    doc.end();
  });
}

export { buildLeaveRequestPdf };