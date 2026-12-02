import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("Connecting to MySQL database 'ivaluecoe' on localhost:3306...");
  try {
    const inquiries = await prisma.contactInquiry.findMany();
    console.log(`\n[SUCCESS] Connected! Total contact_inquiries rows: ${inquiries.length}`);
    inquiries.forEach((item) => {
      console.log(`- ID: ${item.id}, Name: ${item.fullName}, Email: ${item.workEmail}, Status: ${item.status}`);
    });

    const partners = await prisma.partner.findMany();
    console.log(`\n[SUCCESS] Total partners rows: ${partners.length}`);
    partners.forEach((item) => {
      console.log(`- ID: ${item.id}, Company: ${item.companyName}, Email: ${item.email}, Status: ${item.status}`);
    });
  } catch (err) {
    console.error("\n[CONNECTION ERROR]:", err.message);
  } finally {
    await prisma.$disconnect();
  }
}

main();
