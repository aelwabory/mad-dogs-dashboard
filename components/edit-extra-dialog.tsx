"use client"

import { useEffect, useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"

import { db } from "@/lib/firebase"
import { addDoc, updateDoc, doc, collection } from "firebase/firestore"

interface EditExtraDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  extra: {
    id?: string
    name: string
    price: number
    available?: boolean
  } | null
}

export function EditExtraDialog({ open, onOpenChange, extra }: EditExtraDialogProps) {
  const [name, setName] = useState("")
  const [price, setPrice] = useState("")

  // Load current values into form
  useEffect(() => {
    if (extra) {
      setName(extra.name || "")
      setPrice(extra.price != null ? String(extra.price) : "")
    } else {
      setName("")
      setPrice("")
    }
  }, [extra])

  const handleSave = async () => {
    if (!name.trim()) {
      alert("Name is required")
      return
    }

    const numberPrice = Number(price)
    if (isNaN(numberPrice)) {
      alert("Price must be a number")
      return
    }

    // -----------------------------
    // 🔥 FIXED: Proper add vs update
    // -----------------------------
    try {
      if (extra?.id) {
        // EDIT → update existing Firestore doc
        await updateDoc(doc(db, "extras", extra.id), {
          name: name.trim(),
          price: numberPrice,
          available: true,
        })
      } else {
        // ADD → create new Firestore doc
        await addDoc(collection(db, "extras"), {
          name: name.trim(),
          price: numberPrice,
          available: true,
        })
      }
    } catch (err) {
      console.error("Error saving extra:", err)
      alert("Error saving extra")
    }

    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{extra?.id ? "Edit Extra" : "Add Extra"}</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div>
            <label className="block text-sm font-medium mb-1">Extra Name</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Cheese"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Price (EGP)</label>
            <Input
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="30"
              type="number"
              min="0"
            />
          </div>
        </div>

        <DialogFooter>
          <Button onClick={handleSave} className="w-full">
            Save
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
