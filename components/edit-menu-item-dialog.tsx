"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

interface MenuItem {
  id: string
  name: string
  description: string
  price: string
  category: string
  available: boolean
}

interface EditMenuItemDialogProps {
  item: MenuItem | null
  open: boolean
  onOpenChange: (open: boolean) => void
  onSave: (item: MenuItem) => void
}

const EMPTY_ITEM: MenuItem = {
  id: "",
  name: "",
  description: "",
  price: "",
  category: "Hot Dogs",
  available: true,
}

export function EditMenuItemDialog({ item, open, onOpenChange, onSave }: EditMenuItemDialogProps) {
  const [formData, setFormData] = useState<MenuItem>(EMPTY_ITEM)

  // 🔥 CRITICAL FIX:
  // Load item data when dialog opens
  useEffect(() => {
    if (open) {
      setFormData(item || EMPTY_ITEM)
    }
  }, [item, open])

  const handleSave = () => {
    if (!formData.name.trim()) {
      alert("Name is required")
      return
    }
    if (!formData.price.trim()) {
      alert("Price is required")
      return
    }

    onSave(formData)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{item ? "Edit Menu Item" : "Add Menu Item"}</DialogTitle>
          <DialogDescription>
            {item ? "Update your menu item" : "Add a new item to your menu"}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-4">
          <div className="grid gap-2">
            <Label>Item Name</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Classic Hot Dog"
            />
          </div>

          <div className="grid gap-2">
            <Label>Description</Label>
            <Textarea
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              placeholder="Describe your item..."
              rows={3}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label>Price</Label>
              <Input
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: e.target.value })
                }
                placeholder="EGP 100"
              />
            </div>

            <div className="grid gap-2">
              <Label>Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) =>
                  setFormData({ ...formData, category: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Hot Dogs">Hot Dogs</SelectItem>
                  <SelectItem value="Sliders">Sliders</SelectItem>
                  <SelectItem value="Sides">Sides</SelectItem>
                  <SelectItem value="Waffles">Waffles</SelectItem>
                  <SelectItem value="Drinks">Drinks</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex items-center justify-between border p-4 rounded-lg">
            <div>
              <Label>Availability</Label>
              <p className="text-sm text-muted-foreground">Is this item available?</p>
            </div>
            <Switch
              checked={formData.available}
              onCheckedChange={(checked) =>
                setFormData({ ...formData, available: checked })
              }
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSave}>{item ? "Save Changes" : "Add Item"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}