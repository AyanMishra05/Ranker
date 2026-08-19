import { Document, Packer, Paragraph } from "docx";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { writeFile } from "fs/promises";

async function makeDocx() {
  const lines = [
    "Priya Singh",
    "priya.singh.test@example.com | +1 555-0101",
    "Pune, India",
    "",
    "Senior Data Engineer with 3.5 years of experience.",
    "",
    "EDUCATION",
    "Bachelor's Degree in Information Technology, VIT",
    "",
    "SKILLS",
    "Python, SQL, AWS, Apache Spark, ETL, Databricks, Snowflake",
    "",
    "EXPERIENCE",
    "Senior Data Engineer, Cobalt Systems (2021-03 - Present)",
    "Designed and scaled ETL pipelines processing 2TB per day using Apache Spark on Databricks. Migrated legacy warehouse to Snowflake.",
  ];
  const doc = new Document({
    sections: [{ children: lines.map((l) => new Paragraph(l)) }],
  });
  const buffer = await Packer.toBuffer(doc);
  await writeFile("scripts/fixtures/resume2.docx", buffer);
  console.log("docx created");
}

async function makePdf() {
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([612, 792]);
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const lines = [
    "Rahul Sharma",
    "rahul.sharma.test@example.com | +1 555-0100",
    "Bengaluru, India",
    "",
    "Data Engineer with 4 years of experience.",
    "",
    "EDUCATION",
    "Bachelor's Degree in Computer Science, IIT Bombay",
    "",
    "SKILLS",
    "Python, SQL, AWS, Apache Spark, ETL, Apache Airflow, PostgreSQL",
    "",
    "EXPERIENCE",
    "Data Engineer, Northwind Analytics (2022-01 - Present)",
    "Led the redesign of ETL pipelines using Python and Apache Spark,",
    "reducing pipeline runtime by 40%. Built AWS Glue jobs and",
    "orchestrated workflows with Apache Airflow.",
  ];
  let y = 740;
  for (const line of lines) {
    page.drawText(line, { x: 50, y, size: 12, font });
    y -= 20;
  }
  const bytes = await pdfDoc.save();
  await writeFile("scripts/fixtures/resume1.pdf", bytes);
  console.log("pdf created");
}

async function makeCorruptPdf() {
  await writeFile("scripts/fixtures/corrupt.pdf", Buffer.from("this is not a real pdf file"));
  console.log("corrupt pdf created");
}

await makeDocx();
await makePdf();
await makeCorruptPdf();
