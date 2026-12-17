"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatINR } from "@/lib/utils";

interface FinanceChartDatum {
  label: string;
  amount: number;
}

export function FinanceBarChart({
  income,
  expenses,
  savings,
}: {
  income: number;
  expenses: number;
  savings: number;
}) {
  const data: FinanceChartDatum[] = [
    { label: "Income", amount: income },
    { label: "Expenses", amount: expenses },
    { label: "Net Savings", amount: Math.max(0, savings) },
  ];

  return (
    <div className="h-44 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#29313A" vertical={false} />
          <XAxis
            dataKey="label"
            stroke="#9AA6B2"
            fontSize={11}
            tickLine={false}
            axisLine={false}
          />
          <YAxis
            stroke="#9AA6B2"
            fontSize={11}
            tickLine={false}
            axisLine={false}
            tickFormatter={(v: number) => `₹${v}`}
          />
          <Tooltip
            cursor={{ fill: "rgba(34, 211, 238, 0.06)" }}
            contentStyle={{
              backgroundColor: "#15191E",
              border: "1px solid #29313A",
              borderRadius: "8px",
              color: "#F4F7FA",
              fontSize: "12px",
            }}
            formatter={(value) => formatINR(Number(value ?? 0))}
          />
          <Bar dataKey="amount" fill="#22D3EE" radius={[6, 6, 0, 0]} maxBarSize={44} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
