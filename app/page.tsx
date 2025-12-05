"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"

import { AppSidebar } from "@/components/app-sidebar"
import { TopNavbar } from "@/components/top-navbar"
import { StatCard } from "@/components/stat-card"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DollarSign, ShoppingBag, TrendingUp, Flame } from "lucide-react"
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts"

interface AnalyticsOrder {
  total: number
  paymentMethod: string
  orderType: string
  createdAt: Date | null
  items: { name: string; quantity: number }[]
}

export default function DashboardPage() {
  const [orders, setOrders] = useState<AnalyticsOrder[]>([])

  // 🔥 Subscribe to orders collection
  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"))
    const unsub = onSnapshot(q, (snap) => {
      const list: AnalyticsOrder[] = []
      snap.forEach((docSnap) => {
        const data: any = docSnap.data()

        const createdAt =
          data.createdAt?.toDate ? (data.createdAt.toDate() as Date) : null

        const items = Array.isArray(data.items)
          ? data.items.map((i: any) => ({
              name: i.name ?? "Item",
              quantity: i.quantity ?? 1,
            }))
          : []

        list.push({
          total: data.total ?? 0,
          paymentMethod: data.paymentMethod ?? "Unknown",
          orderType: data.orderType ?? "takeaway",
          createdAt,
          items,
        })
      })
      setOrders(list)
    })
    return () => unsub()
  }, [])

  // ----- 🔢 Analytics Calculations -----

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const todaysOrders = orders.filter(
    (o) => o.createdAt && o.createdAt >= today,
  )

  const todaysRevenue = todaysOrders.reduce((sum, o) => sum + o.total, 0)
  const todaysCount = todaysOrders.length
  const avgTicket = todaysCount > 0 ? todaysRevenue / todaysCount : 0

  // Top selling items today
  const itemCounts: Record<string, number> = {}
  todaysOrders.forEach((o) => {
    o.items.forEach((i) => {
      itemCounts[i.name] = (itemCounts[i.name] || 0) + i.quantity
    })
  })

  const sortedItems = Object.entries(itemCounts)
    .map(([name, qty]) => ({ name, qty }))
    .sort((a, b) => b.qty - a.qty)

  const bestItem = sortedItems[0]?.name ?? "—"

  // Sales last 7 days
  const last7: { name: string; sales: number }[] = []
  for (let i = 6; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    d.setHours(0, 0, 0, 0)

    const totalForDay = orders
      .filter(
        (o) =>
          o.createdAt &&
          o.createdAt.getDate() === d.getDate() &&
          o.createdAt.getMonth() === d.getMonth(),
      )
      .reduce((sum, o) => sum + o.total, 0)

    last7.push({
      name: d.toLocaleDateString("en-US", { weekday: "short" }),
      sales: totalForDay,
    })
  }

  // Order channel breakdown
  const dineIn = todaysOrders.filter(
    (o) => o.orderType === "dine_in",
  ).length
  const takeaway = todaysOrders.filter(
    (o) => o.orderType === "takeaway",
  ).length
  const orderChannels = [
    { name: "Dine-in", value: dineIn },
    { name: "Takeaway", value: takeaway },
  ]

  // Top 5 items this week (or all time)
  const globalItemCount: Record<string, { sold: number; revenue: number }> = {}

  orders.forEach((order) => {
    order.items.forEach((item) => {
      if (!globalItemCount[item.name]) {
        globalItemCount[item.name] = { sold: 0, revenue: 0 }
      }
      globalItemCount[item.name].sold += item.quantity
      globalItemCount[item.name].revenue += order.total
    })
  })

  const topItems = Object.entries(globalItemCount)
    .map(([name, data]) => ({
      name,
      sold: data.sold,
      revenue: `EGP ${data.revenue.toFixed(2)}`,
    }))
    .sort((a, b) => b.sold - a.sold)
    .slice(0, 5)

  return (
    <div className="flex min-h-screen">
      <AppSidebar />

      <div className="ml-64 flex-1">
        <TopNavbar />

        <main className="p-6">
          {/* Page Header */}
          <div className="mb-6">
            <h1 className="text-3xl font-bold">Dashboard</h1>
            <p className="text-muted-foreground">Live store analytics</p>
          </div>

          {/* KPI Cards */}
          <div className="mb-6 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <StatCard
              title="Today's Revenue"
              value={`EGP ${todaysRevenue.toFixed(2)}`}
              change=""
              icon={DollarSign}
              trend="up"
            />
            <StatCard
              title="Orders Today"
              value={String(todaysCount)}
              change=""
              icon={ShoppingBag}
              trend="up"
            />
            <StatCard
              title="Average Ticket Size"
              value={`EGP ${avgTicket.toFixed(2)}`}
              change=""
              icon={TrendingUp}
              trend="up"
            />
            <StatCard title="Best-Selling Item" value={bestItem} icon={Flame} />
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-7">
            {/* Sales Over Time */}
            <Card className="lg:col-span-4">
              <CardHeader>
                <CardTitle>Sales (Last 7 Days)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={last7}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" />
                    <YAxis stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Line type="monotone" dataKey="sales" stroke="hsl(var(--primary))" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Order Channels */}
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle>Order Channels (Today)</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={orderChannels}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis type="number" stroke="hsl(var(--muted-foreground))" />
                    <YAxis dataKey="name" type="category" stroke="hsl(var(--muted-foreground))" />
                    <Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--accent))" radius={[0, 8, 8, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Top Selling Items */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Top 5 Selling Items</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topItems.map((item, index) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">
                        {index + 1}
                      </div>
                      <div>
                        <p className="font-medium">{item.name}</p>
                        <p className="text-sm text-muted-foreground">{item.sold} sold</p>
                      </div>
                    </div>
                    <p className="font-semibold">{item.revenue}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
