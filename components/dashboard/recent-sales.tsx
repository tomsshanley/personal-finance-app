import {
    Avatar,
    AvatarFallback,
    AvatarImage,
} from "@/components/ui/avatar"

interface RecentSalesProps {
    transactions: any[];
}

export function RecentSales({ transactions }: RecentSalesProps) {
    return (
        <div className="space-y-8">
            {transactions.map((tx) => (
                <div key={tx.id} className="flex items-center">
                    <Avatar className="h-9 w-9">
                        <AvatarImage src="/avatars/01.png" alt="Avatar" />
                        <AvatarFallback>{tx.type === 'income' ? '+' : '-'}</AvatarFallback>
                    </Avatar>
                    <div className="ml-4 space-y-1">
                        <p className="text-sm font-medium leading-none">{tx.description}</p>
                        <p className="text-sm text-muted-foreground">
                            {tx.category?.name || "Uncategorized"}
                        </p>
                    </div>
                    <div className={`ml-auto font-medium ${tx.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                        {tx.type === 'income' ? '+' : '-'}${Number(tx.amount).toFixed(2)}
                    </div>
                </div>
            ))}
            {transactions.length === 0 && (
                <p className="text-sm text-muted-foreground">No recent transactions.</p>
            )}
        </div>
    )
}
