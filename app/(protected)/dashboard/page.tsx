import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DollarSign, CreditCard, Activity } from "lucide-react";
import { Overview } from "@/components/dashboard/overview";
import { RecentSales } from "@/components/dashboard/recent-sales";

const DashboardPage = async () => {
    const session = await auth();
    if (!session?.user?.id) return <div>Unauthorized</div>;

    const transactions = await db.transaction.findMany({
        where: { userId: session.user.id },
        include: { category: true },
        orderBy: { date: 'desc' }
    });

    const budgets = await db.budget.findMany({
        where: { userId: session.user.id }
    });

    // Calculate Total Balance
    const totalBalance = transactions.reduce((sum, t) => {
        return t.type === 'income' ? sum + t.amount.toNumber() : sum - t.amount.toNumber();
    }, 0);

    // Calculate Monthly Expenses (Simple: all time expenses for now, can refine to current month)
    const totalExpenses = transactions
        .filter(t => t.type === 'expense')
        .reduce((sum, t) => sum + t.amount.toNumber(), 0);

    // Active Budgets Count (Simple: all budgets)
    const activeBudgets = budgets.length;

    // Calculate Exceeded Budgets
    let exceededBudgets = 0;
    for (const budget of budgets) {
        const spent = transactions
            .filter(t => t.categoryId === budget.categoryId && t.type === 'expense')
            .reduce((sum, t) => sum + t.amount.toNumber(), 0);
        if (spent > budget.amount.toNumber()) exceededBudgets++;
    }

    // Prepare Chart Data (Group expenses by month)
    const chartDataMap: { [key: string]: number } = {};
    transactions
        .filter(t => t.type === 'expense')
        .forEach(t => {
            const month = t.date.toLocaleString('default', { month: 'short' });
            chartDataMap[month] = (chartDataMap[month] || 0) + t.amount.toNumber();
        });

    const chartData = Object.entries(chartDataMap).map(([name, total]) => ({ name, total }));

    // Recent Transactions (Top 5)
    const recentTransactions = transactions.slice(0, 5);

    return (
        <div className="p-4 space-y-4">
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Balance
                        </CardTitle>
                        <DollarSign className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${totalBalance.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground">
                            Lifetime balance
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Expenses
                        </CardTitle>
                        <CreditCard className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">${totalExpenses.toFixed(2)}</div>
                        <p className="text-xs text-muted-foreground">
                            All time expenses
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Active Budgets
                        </CardTitle>
                        <Activity className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{activeBudgets}</div>
                        <p className="text-xs text-muted-foreground">
                            {exceededBudgets} Exceeded
                        </p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
                <Card className="col-span-4">
                    <CardHeader>
                        <CardTitle>Overview</CardTitle>
                    </CardHeader>
                    <CardContent className="pl-2">
                        <Overview data={chartData} />
                    </CardContent>
                </Card>
                <Card className="col-span-3">
                    <CardHeader>
                        <CardTitle>Recent Sales</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <RecentSales transactions={recentTransactions} />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

export default DashboardPage;
