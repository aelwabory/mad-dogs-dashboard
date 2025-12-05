"use client"

import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"

interface Order {
  id: string
  time: string
  items: string[]
  total: string
  paymentMethod: string
  status: string
  customer?: string
  orderType: string
}

interface OrderDrawerProps {
  order: Order | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function OrderDrawer({ order, open, onOpenChange }: OrderDrawerProps) {
  if (!order) return null

  const statusColor =
    {
      completed: "bg-green-100 text-green-800",
      pending: "bg-yellow-100 text-yellow-800",
      cancelled: "bg-red-100 text-red-800",
      processing: "bg-blue-100 text-blue-800",
    }[order.status.toLowerCase()] || "bg-gray-100 text-gray-800"

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full sm:max-w-lg">
        <SheetHeader>
          <SheetTitle>Order Details</SheetTitle>
        </SheetHeader>

        <div className="mt-6 space-y-6">
          {/* Order Header */}
          <div>
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Order {order.id}</h3>
              <Badge className={statusColor}>{order.status}</Badge>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{order.time}</p>
          </div>

          <Separator />

          {/* Order Info */}
          <div className="space-y-3">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Order Type</p>
              <p className="text-base font-medium">{order.orderType}</p>
            </div>
            {order.customer && (
              <div>
                <p className="text-sm font-medium text-muted-foreground">Customer</p>
                <p className="text-base font-medium">{order.customer}</p>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-muted-foreground">Payment Method</p>
              <p className="text-base font-medium">{order.paymentMethod}</p>
            </div>
          </div>

          <Separator />

          {/* Order Items */}
          <div>
            <h4 className="mb-3 font-semibold">Items</h4>
            <div className="space-y-2">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between text-sm">
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>

          <Separator />

          {/* Order Timeline */}
          <div>
            <h4 className="mb-3 font-semibold">Timeline</h4>
            <div className="space-y-3">
              <div className="flex gap-3">
                <div className="mt-1 h-2 w-2 rounded-full bg-primary" />
                <div>
                  <p className="text-sm font-medium">Order Placed</p>
                  <p className="text-xs text-muted-foreground">{order.time}</p>
                </div>
              </div>
              {order.status.toLowerCase() !== "pending" && (
                <div className="flex gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-primary" />
                  <div>
                    <p className="text-sm font-medium">Order Processing</p>
                    <p className="text-xs text-muted-foreground">2 minutes ago</p>
                  </div>
                </div>
              )}
              {order.status.toLowerCase() === "completed" && (
                <div className="flex gap-3">
                  <div className="mt-1 h-2 w-2 rounded-full bg-primary" />
                  <div>
                    <p className="text-sm font-medium">Order Completed</p>
                    <p className="text-xs text-muted-foreground">Just now</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Total */}
          <div className="flex items-center justify-between rounded-lg bg-muted p-4">
            <span className="font-semibold">Total</span>
            <span className="text-xl font-bold text-primary">{order.total}</span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  )
}
