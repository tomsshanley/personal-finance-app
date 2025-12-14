import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const BudgetSchema = z.object({
    amount: z.coerce.number(),
    period: z.string().default("monthly"), // monthly, yearly, etc. - keeping simple for now
    startDate: z.string().datetime().or(z.string()),
    endDate: z.string().datetime().or(z.string()).optional(),
    categoryId: z.string(),
});

export async function GET(req: Request) {
    try {
        const session = await auth();

        if (!session?.user?.id) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const budgets = await db.budget.findMany({
            where: {
                userId: session.user.id,
            },
            include: {
                category: true,
            },
        });

        return NextResponse.json(budgets);
    } catch (error) {
        console.log("[BUDGETS_GET]", error);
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
        const { amount, period, startDate, categoryId } = BudgetSchema.parse(body);

        // Check if budget for category already exists
        const existingBudget = await db.budget.findFirst({
            where: {
                userId: session.user.id,
                categoryId: categoryId
            }
        });

        if (existingBudget) {
            return new NextResponse("Budget for this category already exists", { status: 400 });
        }

        const budget = await db.budget.create({
            data: {
                userId: session.user.id,
                amount,
                period,
                startDate: new Date(startDate),
                categoryId,
            },
        });

        return NextResponse.json(budget);
    } catch (error) {
        console.log("[BUDGETS_POST]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
