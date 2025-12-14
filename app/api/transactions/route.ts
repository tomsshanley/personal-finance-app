import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const TransactionSchema = z.object({
    amount: z.coerce.number(),
    description: z.string().min(1),
    date: z.string().datetime().or(z.string()), // Accept ISO string
    type: z.string(),
    categoryId: z.string().optional(),
});

export async function GET(req: Request) {
    try {
        const session = await auth();

        if (!session?.user?.id) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const { searchParams } = new URL(req.url);
        const limit = searchParams.get("limit");

        const transactions = await db.transaction.findMany({
            where: {
                userId: session.user.id,
            },
            include: {
                category: true,
            },
            orderBy: {
                date: "desc",
            },
            take: limit ? parseInt(limit) : undefined,
        });

        return NextResponse.json(transactions);
    } catch (error) {
        console.log("[TRANSACTIONS_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}

export async function POST(req: Request) {
    try {
        const session = await auth();

        if (!session?.user?.id) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const body = await req.json();
        const { amount, description, date, type, categoryId } = TransactionSchema.parse(body);

        const transaction = await db.transaction.create({
            data: {
                userId: session.user.id,
                amount,
                description,
                date: new Date(date),
                type,
                categoryId,
            },
        });

        return NextResponse.json(transaction);
    } catch (error) {
        console.log("[TRANSACTIONS_POST]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
