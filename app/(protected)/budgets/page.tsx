import { auth } from "@/auth";
import { db } from "@/lib/db";
import { BudgetCard } from "@/components/budgets/budget-card";
import { CreateBudgetDialog } from "@/components/budgets/create-budget-dialog";

const BudgetsPage = async () => {
    const session = await auth();
    if (!session?.user?.id) return <div>Unauthorized</div>;

    const budgets = await db.budget.findMany({
        where: { userId: session.user.id },
        include: { category: true }
    });

    // Calculate spent amount per category (This is a heavy query, should be optimized in real app)
    const transactions = await db.transaction.findMany({
        where: {
            userId: session.user.id,
            // Simple logic: get all transactions for now. 
            // Ideally filter by current month/budget period.
        }
    });

    const categories = await db.category.findMany();

    const getSpentForCategory = (categoryId: string) => {
        return transactions
            .filter(t => t.categoryId === categoryId && t.type === 'expense')
            .reduce((sum, t) => sum + t.amount.toNumber(), 0);
    };

    return (
        <div className="p-8 space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Budgets</h1>
                <CreateBudgetDialog categories={categories} />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {budgets.map(budget => (
                    <BudgetCard
                        key={budget.id}
                        budget={budget}
                        spent={getSpentForCategory(budget.categoryId)}
                    />
                ))}
                {budgets.length === 0 && (
                    <p className="text-muted-foreground col-span-full">
                        No budgets set. Create one to start tracking your spending limit.
                    </p>
                )}
            </div>
        </div>
    );
}

export default BudgetsPage;
