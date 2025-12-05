"use client"

import { useEffect, useState } from "react"
import { collection, onSnapshot, query, orderBy } from "firebase/firestore"
import { db } from "@/lib/firebase"

import { AppSidebar } from "@/components/app-sidebar"
import { TopNavbar } from "@/components/top-navbar"
import { Card, CardContent } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Eye, Download } from "lucide-react"
import { OrderDrawer } from "@/components/order-drawer"

interface OrdersTableOrder {
  id: string // e.g. "#MD-1234"
  time: string
  items: string[]
  total: string
  paymentMethod: string
  status: string
  orderType: string
  customer?: string
  createdAt: Date | null
}

type DateFilter = "all" | "today" | "week" | "month" | "year"

export default function OrdersPage() {
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [orderTypeFilter, setOrderTypeFilter] = useState("all")
  const [dateFilter, setDateFilter] = useState<DateFilter>("all")
  const [orders, setOrders] = useState<OrdersTableOrder[]>([])
  const [selectedOrder, setSelectedOrder] = useState<OrdersTableOrder | null>(null)
  const [drawerOpen, setDrawerOpen] = useState(false)

  // 🔄 Live subscription to Firestore `orders`
  useEffect(() => {
    const q = query(collection(db, "orders"), orderBy("createdAt", "desc"))

    const unsub = onSnapshot(q, (snap) => {
      const list: OrdersTableOrder[] = []
      snap.forEach((docSnap) => {
        const data: any = docSnap.data()

        const createdAt =
          data.createdAt && data.createdAt.toDate ? (data.createdAt.toDate() as Date) : null
        const time = createdAt ? createdAt.toLocaleString() : "—"

        const itemsStrings: string[] = Array.isArray(data.items)
          ? data.items.map((item: any) => {
              const qty = item.quantity ?? 1
              const name = item.name ?? "Item"
              return `${qty}x ${name}`
            })
          : []

        const totalNum = typeof data.total === "number" ? data.total : 0

        const orderId =
          data.orderNumber && typeof data.orderNumber === "string"
            ? `#${data.orderNumber}`
            : `#${docSnap.id.slice(0, 6)}`

        const status = (data.status ?? "Completed") as string
        const orderTypeRaw = (data.orderType ?? "dine_in") as string
        const orderTypeFormatted =
          orderTypeRaw === "dine_in"
            ? "Dine-in"
            : orderTypeRaw === "takeaway"
            ? "Takeaway"
            : orderTypeRaw

        list.push({
          id: orderId,
          time,
          items: itemsStrings,
          total: `EGP ${totalNum.toFixed(2)}`,
          paymentMethod: data.paymentMethod ?? "Unknown",
          status,
          orderType: orderTypeFormatted,
          customer: data.customer ?? "",
          createdAt,
        })
      })

      setOrders(list)
    })

    return () => unsub()
  }, [])

  const now = new Date()

  const matchesDateFilter = (row: OrdersTableOrder): boolean => {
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

  const filteredOrders = orders.filter((order) => {
    const matchesSearch =
      order.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (order.customer ?? "").toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus =
      statusFilter === "all" || order.status.toLowerCase() === statusFilter

    const matchesOrderType =
      orderTypeFilter === "all" || order.orderType.toLowerCase() === orderTypeFilter

    const matchesDate = matchesDateFilter(order)

    return matchesSearch && matchesStatus && matchesOrderType && matchesDate
  })

  const handleViewOrder = (order: OrdersTableOrder) => {
    setSelectedOrder(order)
    setDrawerOpen(true)
  }

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      completed: "bg-green-100 text-green-800 hover:bg-green-100",
      pending: "bg-yellow-100 text-yellow-800 hover:bg-yellow-100",
      cancelled: "bg-red-100 text-red-800 hover:bg-red-100",
      processing: "bg-blue-100 text-blue-800 hover:bg-blue-100",
    }
    return statusConfig[status.toLowerCase() as keyof typeof statusConfig] || "bg-gray-100 text-gray-800"
  }

  const escapeCsv = (value: string) =>
    `"${value.replace(/"/g, '""')}"`

  const handleExportCsv = () => {
    if (filteredOrders.length === 0) return

    const header = [
      "Order ID",
      "Date & Time",
      "Customer",
      "Items",
      "Total",
      "Payment Method",
      "Type",
      "Status",
    ]

    const rows = filteredOrders.map((o) => [
      o.id,
      o.time,
      o.customer || "",
      o.items.join(" | "),
      o.total,
      o.paymentMethod,
      o.orderType,
      o.status,
    ])

    const csv =
      header.map(escapeCsv).join(",") +
      "\r\n" +
      rows.map((r) => r.map(escapeCsv).join(",")).join("\r\n")

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.setAttribute("download", "orders.csv")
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
              <h1 className="text-3xl font-bold">Orders</h1>
              <p className="text-muted-foreground">Manage and track all your orders</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-6">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="search"
                    placeholder="Search by order ID or customer..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-9"
                  />
                </div>

                <div className="flex gap-3 flex-wrap">
                  <Select value={statusFilter} onValueChange={setStatusFilter}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Status</SelectItem>
                      <SelectItem value="pending">Pending</SelectItem>
                      <SelectItem value="processing">Processing</SelectItem>
                      <SelectItem value="completed">Completed</SelectItem>
                      <SelectItem value="cancelled">Cancelled</SelectItem>
                    </SelectContent>
                  </Select>

                  <Select value={orderTypeFilter} onValueChange={setOrderTypeFilter}>
                    <SelectTrigger className="w-[150px]">
                      <SelectValue placeholder="Order Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      <SelectItem value="dine-in">Dine-in</SelectItem>
                      <SelectItem value="takeaway">Takeaway</SelectItem>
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

          {/* Orders Table */}
          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order ID</TableHead>
                    <TableHead>Time</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Items</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">{order.id}</TableCell>
                      <TableCell className="text-sm text-muted-foreground">{order.time}</TableCell>
                      <TableCell>{order.customer || "—"}</TableCell>
                      <TableCell className="max-w-[200px] truncate text-sm">
                        {order.items.join(", ")}
                      </TableCell>
                      <TableCell className="font-semibold">{order.total}</TableCell>
                      <TableCell>{order.paymentMethod}</TableCell>
                      <TableCell>{order.orderType}</TableCell>
                      <TableCell>
                        <Badge className={getStatusBadge(order.status)}>{order.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <Button variant="ghost" size="sm" onClick={() => handleViewOrder(order)}>
                          <Eye className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}

                  {filteredOrders.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={9} className="py-10 text-center text-muted-foreground">
                        No orders yet.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Results count */}
          <div className="mt-4 text-sm text-muted-foreground">
            Showing {filteredOrders.length} of {orders.length} orders
          </div>
        </main>
      </div>

      <OrderDrawer order={selectedOrder as any} open={drawerOpen} onOpenChange={setDrawerOpen} />
    </div>
  )
}
