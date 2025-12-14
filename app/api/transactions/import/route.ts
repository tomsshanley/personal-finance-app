import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import Papa from "papaparse";
// @ts-ignore
import { parse as parseOfx } from "ofx-parser";
import { parse as parseQif } from "./qif-parser"; // We will implement a simple QIF parser

const BATCH_SIZE = 100;

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const formData = await req.formData();
        const file = formData.get("file") as File;

        if (!file) {
            return new NextResponse("No file uploaded", { status: 400 });
        }

        const buffer = await file.arrayBuffer();
        const content = new TextDecoder().decode(buffer);
        const fileName = file.name.toLowerCase();

        let transactions: any[] = [];

        if (fileName.endsWith(".csv")) {
            const result = Papa.parse(content, { header: false, skipEmptyLines: true });

            transactions = result.data.map((row: any) => {
                // Heuristic to detect if it's our target format or a generic headered one
                // Attempt to parse row based on user provided format: Date, Amount, Description, Balance
                // row[0] = Date (DD/MM/YYYY), row[1] = Amount, row[2] = Description

                let dateStr = row[0];
                let amountStr = row[1];
                let description = row[2];

                // Handle Date DD/MM/YYYY
                let date;
                if (dateStr && dateStr.includes("/")) {
                    const parts = dateStr.split("/");
                    if (parts.length === 3) {
                        // Assume DD/MM/YYYY
                        date = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
                    }
                }

                if (!date || isNaN(date.getTime())) {
                    // Fallback to standard parsing or try other columns if this format doesn't match
                    date = new Date(row[0]);
                }

                return {
                    amount: parseFloat(amountStr),
                    date: date,
                    description: description || "Imported CSV Transaction",
                    type: parseFloat(amountStr) > 0 ? "income" : "expense"
                };
            }).filter((t: any) => !isNaN(t.amount) && !isNaN(t.date.getTime()));
        } else if (fileName.endsWith(".qfx") || fileName.endsWith(".ofx")) {
            const data = await parseOfx(content);
            const bankAcct = data.OFX?.BANKMSGSRSV1?.STMTTRNRS?.STMTRS?.BANKTRANLIST?.STMTTRN;
            if (Array.isArray(bankAcct)) {
                transactions = bankAcct.map((tx: any) => ({
                    amount: parseFloat(tx.TRNAMT),
                    date: new Date(tx.DTPOSTED.slice(0, 4) + "-" + tx.DTPOSTED.slice(4, 6) + "-" + tx.DTPOSTED.slice(6, 8)),
                    description: tx.NAME,
                    importedId: tx.FITID,
                    type: parseFloat(tx.TRNAMT) > 0 ? "income" : "expense"
                }));
            } else if (bankAcct) {
                // Single transaction case
                transactions = [{
                    amount: parseFloat(bankAcct.TRNAMT),
                    date: new Date(bankAcct.DTPOSTED.slice(0, 4) + "-" + bankAcct.DTPOSTED.slice(4, 6) + "-" + bankAcct.DTPOSTED.slice(6, 8)),
                    description: bankAcct.NAME,
                    importedId: bankAcct.FITID,
                    type: parseFloat(bankAcct.TRNAMT) > 0 ? "income" : "expense"
                }];
            }
        } else if (fileName.endsWith(".qif")) {
            const data = parseQif(content);
            transactions = data.map((tx: any) => ({
                amount: tx.amount,
                date: new Date(tx.date),
                description: tx.payee || tx.memo || "Imported QIF Transaction",
                type: tx.amount > 0 ? "income" : "expense"
            }));
        } else {
            return new NextResponse("Unsupported file format", { status: 400 });
        }

        // Batch insert transactions
        let createdCount = 0;
        for (const tx of transactions) {
            // Check for duplicates if importedId exists
            if (tx.importedId) {
                const existing = await db.transaction.findFirst({
                    where: {
                        importedId: tx.importedId,
                        userId: session.user.id
                    }
                });
                if (existing) continue;
            }

            // Also check for fuzzy duplicates for CSV/QIF (same date, amount, description)
            if (!tx.importedId) {
                const existing = await db.transaction.findFirst({
                    where: {
                        userId: session.user.id,
                        amount: tx.amount,
                        date: tx.date,
                        description: tx.description
                    }
                });
                if (existing) continue;
            }

            await db.transaction.create({
                data: {
                    userId: session.user.id,
                    amount: tx.amount,
                    date: tx.date,
                    description: tx.description,
                    type: tx.type,
                    importedId: tx.importedId
                }
            });
            createdCount++;
        }

        return NextResponse.json({ count: createdCount });
    } catch (error) {
        console.log("[IMPORT_POST]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
