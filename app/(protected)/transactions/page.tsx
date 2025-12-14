import { auth } from "@/auth";
import { db } from "@/lib/db";
import { columns } from "@/components/transactions/columns";
import { DataTable } from "@/components/transactions/data-table";
import { ImportButton } from "@/components/transactions/import-button";

const TransactionsPage = async () => {
    const session = await auth();

    if (!session?.user?.id) {
        return <div>Unauthorized</div>
    }

    // Fetch transactions directly in server component
    const data = await db.transaction.findMany({
        where: {
            userId: session.user.id
        },
        include: {
            category: true
        },
        orderBy: {
            date: 'desc'
        }
    });

    // Transform Decimal to number for the table (can be unsafe for large numbers but fine for display here)
    const formattedData = data.map(tx => ({
        id: tx.id,
        amount: tx.amount.toNumber(),
        description: tx.description,
        date: tx.date.toISOString(),
        type: tx.type,
        category: tx.category ? { name: tx.category.name } : undefined
    }));

    return (
        <div className="p-8 space-y-8">
            <div className="flex items-center justify-between">
                <h1 className="text-3xl font-bold">Transactions</h1>
                <ImportButton />
            </div>
            <DataTable columns={columns} data={formattedData} />
        </div>
    );
}

export default TransactionsPage;
