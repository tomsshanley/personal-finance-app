import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateCategoryDialog } from "@/components/categories/create-category-dialog";
import { CategorySpendingChart } from "@/components/categories/category-spending-chart";

const CategoriesPage = async () => {
    const session = await auth();
    if (!session?.user?.id) return <div>Unauthorized</div>;

    const categories = await db.category.findMany({
        where: { userId: session.user.id },
        orderBy: { name: 'asc' },
        include: {
            _count: {
                select: { transactions: true }
            }
        }
    });

    // Calculate spending for each category
    // Note: inefficient for large datasets, should aggregate in DB
    const transactions = await db.transaction.findMany({
        where: {
            userId: session.user.id,
            type: 'expense'
        }
    });

    const spendingMap: { [key: string]: number } = {};
    transactions.forEach(t => {
        if (t.categoryId) {
            spendingMap[t.categoryId] = (spendingMap[t.categoryId] || 0) + t.amount.toNumber();
        }
    });

    // Prepare chart data
    const chartData = categories
        .filter(c => c.type === 'expense' && spendingMap[c.id] > 0)
        .map((c, index) => ({
            name: c.name,
            value: spendingMap[c.id] || 0,
            fill: `hsl(var(--chart-${(index % 5) + 1}))`
        }));

    return (
        <div className="p-8 space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Categories</h1>
                <CreateCategoryDialog />
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Spending by Category</CardTitle>
                    </CardHeader>
                    <CardContent>
                        {chartData.length > 0 ? (
                            <CategorySpendingChart data={chartData} />
                        ) : (
                            <div className="h-[350px] flex items-center justify-center text-muted-foreground">
                                No expense data to display
                            </div>
                        )}
                    </CardContent>
                </Card>

                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Your Categories</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="space-y-4">
                            {categories.map(category => (
                                <div key={category.id} className="flex items-center justify-between p-2 border rounded-md">
                                    <div>
                                        <p className="font-medium">{category.name}</p>
                                        <p className="text-xs text-muted-foreground capitalize">{category.type}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="text-sm font-medium">
                                            {category.type === 'expense' && spendingMap[category.id]
                                                ? `$${spendingMap[category.id].toFixed(2)}`
                                                : '-'
                                            }
                                        </p>
                                        <p className="text-xs text-muted-foreground">
                                            {category._count.transactions} transactions
                                        </p>
                                    </div>
                                </div>
                            ))}
                            {categories.length === 0 && (
                                <p className="text-center text-muted-foreground">No categories found.</p>
                            )}
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default CategoriesPage;
