import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { z } from "zod";

const categorySchema = z.object({
    name: z.string().min(1, "Name is required"),
    type: z.enum(["income", "expense"]).default("expense"),
});

export async function POST(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const json = await req.json();
        const body = categorySchema.parse(json);

        const existingCategory = await db.category.findFirst({
            where: {
                name: body.name,
                userId: session.user.id
            }
        });

        if (existingCategory) {
            return new NextResponse("Category already exists", { status: 400 });
        }

        const category = await db.category.create({
            data: {
                name: body.name,
                type: body.type,
                userId: session.user.id,
            },
        });

        return NextResponse.json(category);
    } catch (error) {
        if (error instanceof z.ZodError) {
            return new NextResponse(JSON.stringify(error.issues), { status: 422 });
        }
        console.log("[CATEGORIES_POST]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}

export async function GET(req: Request) {
    try {
        const session = await auth();
        if (!session?.user?.id) {
            return new NextResponse("Unauthorized", { status: 401 });
        }

        const categories = await db.category.findMany({
            where: {
                userId: session.user.id,
            },
            orderBy: {
                name: 'asc'
            }
        });

        return NextResponse.json(categories);
    } catch (error) {
        console.log("[CATEGORIES_GET]", error);
        return new NextResponse("Internal Error", { status: 500 });
    }
}
