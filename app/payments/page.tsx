"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"

import { AppSidebar } from "@/components/app-sidebar"
import { TopNavbar } from "@/components/top-navbar"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { DollarSign, CreditCard, Banknote, Download } from "lucide-react"

type PaymentRow = {
  id: string
  orderId: string
  amountNumber: number
  amount: string
  method: string
  status: string
  date: string
  createdAt: Date | null
}

type DateFilter = "all" | "today" | "week" | "month" | "year"

export default function PaymentsPage() {
  const [methodFilter, setMethodFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState<DateFilter>("all")
  const [payments, setPayments] = useState<PaymentRow[]>([])

  // 🔄 Live subscription to Firestore `orders` as payments
  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"))

    const unsub = onSnapshot(q, (snap) => {
      const list: PaymentRow[] = []

      snap.forEach((docSnap) => {
        const data: any = docSnap.data()

        const createdAt =
          data.createdAt && data.createdAt.toDate ? (data.createdAt.toDate() as Date) : null
        const date = createdAt ? createdAt.toLocaleString() : "—"

        const totalNum = typeof data.total === "number" ? data.total : 0
        const method = (data.paymentMethod ?? "Unknown") as string
        const status = (data.status ?? "Completed") as string

        const orderNumber =
          data.orderNumber && typeof data.orderNumber === "string"
            ? `#${data.orderNumber}`
            : `#${docSnap.id.slice(0, 6)}`

        const paymentId = `PAY-${docSnap.id.slice(0, 6).toUpperCase()}`

        list.push({
          id: paymentId,
          orderId: orderNumber,
          amountNumber: totalNum,
          amount: `EGP ${totalNum.toFixed(2)}`,
          method,
          status,
          date,
          createdAt,
        })
      })

      setPayments(list)
    })

    return () => unsub()
  }, [])

  const now = new Date()

  const matchesDateFilter = (row: PaymentRow): boolean => {
    if (dateFilter === "all" || !row.createdAt) return true

    const d = row.createdAt
    const sameDay = d.toDateString() === now.toDateString()

    if (dateFilter === "today") return sameDay

    const diffMs = now.getTime() - d.getTime()
    const diffDays = diffMs / (1000 * 60 * 60 * 24)

    if (dateFilter === "week") return diffDays <= 7
    if (dateFilter === "month")
      return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
    if (dateFilter === "year") return d.getFullYear() === now.getFullYear()

    return true
  }

  const filteredPayments = payments.filter((payment) => {
    const matchesMethod =
      methodFilter === "all" || payment.method.toLowerCase() === methodFilter
    const matchesStatus =
      statusFilter === "all" || payment.status.toLowerCase() === statusFilter
    const matchesDate = matchesDateFilter(payment)
    return matchesMethod && matchesStatus && matchesDate
  })

  // Calculate totals (based on ALL payments, not only filtered)
  const completedPayments = payments.filter(
    (p) => p.status.toLowerCase() === "completed",
  )

  const totalCollected = completedPayments.reduce(
    (sum, p) => sum + p.amountNumber,
    0,
  )

  const cashTotal = completedPayments
    .filter((p) => p.method.toLowerCase() === "cash")
    .reduce((sum, p) => sum + p.amountNumber, 0)

  const cardTotal = completedPayments
    .filter((p) => p.method.toLowerCase() === "card")
    .reduce((sum, p) => sum + p.amountNumber, 0)

  const cashPercent =
    totalCollected > 0 ? Math.round((cashTotal / totalCollected) * 100) : 0
  const cardPercent =
    totalCollected > 0 ? Math.round((cardTotal / totalCollected) * 100) : 0

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      completed: "bg-green-100 text-green-800 hover:bg-green-100",
      pending: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
      refunded: "bg-red-100 text-red-800 hover:bg-red-100",
      failed: "bg-gray-100 text-gray-800 hover:bg-gray-100",
    }
    return statusConfig[status.toLowerCase() as keyof typeof statusConfig] || "bg-gray-100 text-gray-800"
  }

  const escapeCsv = (value: string) =>
    `"${value.replace(/"/g, '""')}"`

  const handleExportCsv = () => {
    if (filteredPayments.length === 0) return

    const header = [
      "Payment ID",
      "Order ID",
      "Date & Time",
      "Amount",
      "Method",
      "Status",
    ]

    const rows = filteredPayments.map((p) => [
      p.id,
      p.orderId,
      p.date,
      p.amount,
      p.method,
      p.status,
    ])

    const csv =
      header.map(escapeCsv).join(",") +
      "\r\n" +
      rows.map((r) => r.map(escapeCsv).join(",")).join("\r\n")

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", "payments.csv")
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="flex min-h-screen">
      <AppSidebar />

      <div className="ml-64 flex-1">
        <TopNavbar />

        <main className="p-6">
          {/* Page Header */}
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Payments</h1>
              <p className="text-muted-foreground">Track all payment transactions</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          {/* Summary Cards */}
          <div className="mb-6 grid gap-4 md:grid-cols-3">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Total Collected</p>
                    <p className="text-3xl font-bold">EGP {totalCollected.toFixed(2)}</p>
                    <p className="text-xs font-medium text-green-600">Today's & recent orders</p>
                  </div>
                  <div className="rounded-lg bg-primary/10 p-3">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Card Payments</p>
                    <p className="text-3xl font-bold">EGP {cardTotal.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">
                      {cardPercent}% of total
                    </p>
                  </div>
                  <div className="rounded-lg bg-accent/10 p-3">
                    <CreditCard className="h-5 w-5 text-accent" />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="space-y-2">
                    <p className="text-sm font-medium text-muted-foreground">Cash Payments</p>
                    <p className="text-3xl font-bold">EGP {cashTotal.toFixed(2)}</p>
                    <p className="text-xs text-muted-foreground">
                      {cashPercent}% of total
                    </p>
                  </div>
                  <div className="rounded-lg bg-green-500/10 p-3">
                    <Banknote className="h-5 w-5 text-green-600" />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <h3 className="font-semibold">Payment Transactions</h3>

                <div className="flex gap-3 flex-wrap">
                  <Select value={methodFilter} onValueChange={setMethodFilter}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Payment Method" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Methods</SelectItem>
                      <SelectItem value="card">Card</SelectItem>
                      <SelectItem value="cash">Cash</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="refunded">Refunded</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={dateFilter} onValueChange={(v) => setDateFilter(v as DateFilter)}>
                    <SelectTrigger className="w-[170px]">
                      <SelectValue placeholder="Date Range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Time</SelectItem>
                      <SelectItem value="today">Today</SelectItem>
                      <SelectItem value="week">This Week</SelectItem>
                      <SelectItem value="month">This Month</SelectItem>
                      <SelectItem value="year">This Year</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Payments Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Payment ID</TableHead>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Method</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPayments.map((payment) => (
                    <TableRow key={payment.id}>
                      <TableCell className="font-medium">{payment.id}</TableCell>
                      <TableCell className="font-medium text-primary">
                        {payment.orderId}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {payment.date}
                      </TableCell>
                      <TableCell className="font-semibold">{payment.amount}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {payment.method.toLowerCase() === "card" ? (
                            <CreditCard className="h-4 w-4 text-muted-foreground" />
                          ) : payment.method.toLowerCase() === "cash" ? (
                            <Banknote className="h-4 w-4 text-muted-foreground" />
                          ) : null}
                          {payment.method}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge className={getStatusBadge(payment.status)}>
                          {payment.status}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredPayments.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="py-10 text-center text-muted-foreground">
                        No payments found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Results count */}
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredPayments.length} of {payments.length} payments
          </div>
        </main>
      </div>
    </div>
  )
}
