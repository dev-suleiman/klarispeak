"use client";
import { Coins, TrendingUp, TrendingDown } from "lucide-react";
import { cn, formatPoints } from "@/lib/utils";
import { Card } from "@/components/ui/card";

interface PointsDisplayProps {
  balance: number;
  className?: string;
}

export function PointsBadge({ balance, className }: PointsDisplayProps) {
  return (
    <div className={cn("flex items-center gap-1.5 bg-muted px-3 py-1.5 rounded-full", className)}>
      <Coins className="w-3.5 h-3.5 text-accent" />
      <span className="text-sm font-semibold">{formatPoints(balance)} pts</span>
    </div>
  );
}

interface TransactionItemProps {
  amount: number;
  description: string;
  type: string;
  createdAt: Date | string;
}

export function TransactionItem({ amount, description, createdAt }: TransactionItemProps) {
  const isPositive = amount > 0;
  return (
    <div className="flex items-center justify-between py-2.5 border-b border-border last:border-0">
      <div className="flex items-center gap-3">
        <div className={cn(
          "w-8 h-8 rounded-full flex items-center justify-center",
          isPositive ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"
        )}>
          {isPositive
            ? <TrendingUp className="w-4 h-4 text-green-600" />
            : <TrendingDown className="w-4 h-4 text-red-600" />}
        </div>
        <p className="text-sm font-medium">{description}</p>
      </div>
      <span className={cn("font-bold text-sm", isPositive ? "text-green-600" : "text-red-600")}>
        {isPositive ? "+" : ""}{amount}
      </span>
    </div>
  );
}

export function PointsCard({ balance, transactions }: {
  balance: number;
  transactions: { id: string; amount: number; description: string; type: string; createdAt: Date }[];
}) {
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-bold text-lg">Points Balance</h3>
        <div className="text-3xl font-extrabold text-gradient">{formatPoints(balance)}</div>
      </div>
      <div className="space-y-0">
        {transactions.slice(0, 10).map((tx) => (
          <TransactionItem key={tx.id} {...tx} />
        ))}
        {transactions.length === 0 && (
          <p className="text-muted-foreground text-sm text-center py-4">No transactions yet</p>
        )}
      </div>
    </Card>
  );
}
