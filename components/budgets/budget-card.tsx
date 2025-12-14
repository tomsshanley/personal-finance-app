"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Button } from "@/components/ui/button";
import { Edit, Trash } from "lucide-react";

interface BudgetCardProps {
    budget: any; // Type strictly later
    spent: number;
    onEdit?: (budget: any) => void;
    onDelete?: (id: string) => void;
}

export const BudgetCard = ({ budget, spent, onEdit, onDelete }: BudgetCardProps) => {
    const percentage = Math.min((spent / budget.amount) * 100, 100);
    const isExceeded = spent > budget.amount;

    return (
        <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                    {budget.category.name}
                </CardTitle>
                <div className="flex gap-2">
                    <Button variant="ghost" size="icon" className="h-4 w-4" onClick={() => onEdit?.(budget)}>
                        <Edit className="h-3 w-3" />
                    </Button>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">
                    ${budget.amount.toFixed(2)}
                </div>
                <div className="flex justify-between text-xs text-muted-foreground mb-2">
                    <span>Spent: ${spent.toFixed(2)}</span>
                    <span className={isExceeded ? "text-red-500 font-bold" : ""}>
                        {percentage.toFixed(0)}%
                    </span>
                </div>
                <Progress
                    value={percentage}
                    className={isExceeded ? "[&>div]:bg-red-500" : ""}
                />
            </CardContent>
        </Card>
    );
};
