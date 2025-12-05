"use client"

import { useEffect, useState } from "react"
import {
  collection,
  onSnapshot,
  addDoc,
  doc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
} from "firebase/firestore"
import { db } from "@/lib/firebase"

import { AppSidebar } from "@/components/app-sidebar"
import { TopNavbar } from "@/components/top-navbar"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Plus, Edit, Trash2, Grip } from "lucide-react"
import { EditMenuItemDialog } from "@/components/edit-menu-item-dialog"
import { EditExtraDialog } from "@/components/edit-extra-dialog"

interface MenuItem {
  id: string
  name: string
  description: string
  price: string
  category: string
  available: boolean
}

interface ExtraOption {
  id: string
  name: string
  price: number
  available: boolean
}

const categories = ["Hot Dogs", "Sliders", "Sides", "Waffles", "Drinks"]

export default function MenuPage() {
  const [activeCategory, setActiveCategory] = useState("Hot Dogs")
  const [menuItems, setMenuItems] = useState<MenuItem[]>([])
  const [selectedItem, setSelectedItem] = useState<MenuItem | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  const [extras, setExtras] = useState<ExtraOption[]>([])
  const [loadingExtras, setLoadingExtras] = useState(true)
  const [extraDialogOpen, setExtraDialogOpen] = useState(false)
  const [selectedExtra, setSelectedExtra] = useState<ExtraOption | null>(null)

  // 🔄 Listen to menu items
  useEffect(() => {
    const ref = collection(db, "products")

    return onSnapshot(ref, (snap) => {
      const items: MenuItem[] = []
      snap.forEach((docSnap) => {
        const data: any = docSnap.data()
        const numericPrice =
          typeof data.price === "number"
            ? data.price
            : parseFloat(String(data.price).replace(/[^\d.]/g, "")) || 0

        items.push({
          id: docSnap.id,
          name: data.name ?? "",
          description: data.description ?? "",
          price: `EGP ${numericPrice.toFixed(2)}`,
          category: data.category ?? "Hot Dogs",
          available: data.available !== false,
        })
      })
      setMenuItems(items)
    })
  }, [])

  // 🔄 Listen to extras
  useEffect(() => {
    const ref = collection(db, "extras")

    return onSnapshot(ref, (snap) => {
      const list: ExtraOption[] = []
      snap.forEach((docSnap) => {
        const data: any = docSnap.data()
        list.push({
          id: docSnap.id,
          name: data.name ?? "",
          price:
            typeof data.price === "number"
              ? data.price
              : parseFloat(String(data.price).replace(/[^\d.]/g, "")) || 0,
          available: data.available !== false,
        })
      })
      setExtras(list)
      setLoadingExtras(false)
    })
  }, [])

  const filteredItems = menuItems.filter(
    (item) =>
      item.category.trim().toLowerCase() ===
      activeCategory.trim().toLowerCase()
  )

  const handleEditItem = (item: MenuItem) => {
    setSelectedItem(item)
    setDialogOpen(true)
  }

  const handleAddItem = () => {
    setSelectedItem(null)
    setDialogOpen(true)
  }

  // ✅ FIXED: Add OR Update Firestore
  const handleSaveItem = async (updatedItem: any) => {
    const numericPrice = parseFloat(updatedItem.price.replace(/[^\d.]/g, "")) || 0

    const payload = {
      name: updatedItem.name,
      description: updatedItem.description,
      price: numericPrice,
      category: updatedItem.category,
      available: updatedItem.available,
    }

    if (updatedItem.id) {
      // 🔥 EDIT ITEM
      await updateDoc(doc(db, "products", updatedItem.id), payload)
    } else {
      // ➕ ADD NEW ITEM
      await addDoc(collection(db, "products"), {
        ...payload,
        createdAt: serverTimestamp(),
      })
    }

    setDialogOpen(false)
    setSelectedItem(null)
  }

  // ✅ NEW: DELETE ITEM
  const handleDeleteItem = async (itemId: string) => {
    const confirmDelete = confirm("Are you sure you want to delete this item?")
    if (!confirmDelete) return

    await deleteDoc(doc(db, "products", itemId))
  }

  // Toggle availability
  const handleToggleAvailability = async (
    itemId: string,
    currentAvailable: boolean
  ) => {
    await updateDoc(doc(db, "products", itemId), {
      available: !currentAvailable,
    })
  }

  // 🔹 Extras Save Logic (unchanged)
  const handleSaveExtra = async (data: { id?: string; name: string; price: number }) => {
    if (data.id) {
      await updateDoc(doc(db, "extras", data.id), {
        name: data.name,
        price: data.price,
      })
    } else {
      await addDoc(collection(db, "extras"), {
        name: data.name,
        price: data.price,
        available: true,
        createdAt: serverTimestamp(),
      })
    }

    setExtraDialogOpen(false)
    setSelectedExtra(null)
  }

  return (
    <div className="flex min-h-screen">
      <AppSidebar />

      <div className="ml-64 flex-1">
        <TopNavbar />
        <main className="p-6">
          <div className="mb-6 flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold">Menu Management</h1>
              <p className="text-muted-foreground">
                Manage your menu items and categories
              </p>
            </div>
            <Button onClick={handleAddItem}>
              <Plus className="mr-2 h-4 w-4" />
              Add Item
            </Button>
          </div>

          {/* Categories */}
          <div className="mb-6 flex gap-2 overflow-x-auto">
            {categories.map((category) => (
              <Button
                key={category}
                variant={activeCategory === category ? "default" : "outline"}
                onClick={() => setActiveCategory(category)}
                className="whitespace-nowrap"
              >
                {category}
              </Button>
            ))}
          </div>

          {/* MENU GRID */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item) => (
              <Card key={item.id} className="relative">
                <CardContent className="p-6">
                  <div className="mb-4 flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">{item.name}</h3>
                        {!item.available && (
                          <Badge variant="secondary" className="text-xs">
                            Unavailable
                          </Badge>
                        )}
                      </div>
                      <p className="mt-1 text-sm text-muted-foreground line-clamp-2">
                        {item.description}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      {/* EDIT */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleEditItem(item)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>

                      {/* DELETE */}
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteItem(item.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    </div>
                  </div>

                  {/* Price + availability toggle */}
                  <div className="flex items-center justify-between">
                    <span className="text-lg font-bold text-primary">
                      {item.price}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">
                        Available
                      </span>
                      <Switch
                        checked={item.available}
                        onCheckedChange={() =>
                          handleToggleAvailability(item.id, item.available)
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* If no items */}
          {filteredItems.length === 0 && (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground">
                  No items in this category yet
                </p>
                <Button onClick={handleAddItem} className="mt-4">
                  <Plus className="mr-2 h-4 w-4" />
                  Add First Item
                </Button>
              </CardContent>
            </Card>
          )}

          {/* EXTRAS */}
          <div className="mt-8">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Extras & Add-ons</CardTitle>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setSelectedExtra(null)
                      setExtraDialogOpen(true)
                    }}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Extra
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {loadingExtras ? (
                  <p className="text-sm text-muted-foreground">
                    Loading extras...
                  </p>
                ) : extras.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No extras yet. Click "Add Extra" to create one.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {extras.map((extra) => (
                      <div
                        key={extra.id}
                        className="flex items-center justify-between rounded-lg border border-border p-3 hover:bg-accent/5 cursor-pointer"
                        onClick={() => {
                          setSelectedExtra(extra)
                          setExtraDialogOpen(true)
                        }}
                      >
                        <div className="flex items-center gap-3">
                          <Grip className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{extra.name}</span>
                              {!extra.available && (
                                <Badge variant="secondary" className="text-[10px]">
                                  Hidden
                                </Badge>
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground">
                              EGP {extra.price.toFixed(2)}
                            </p>
                          </div>
                        </div>

                        <div
                          className="flex items-center gap-2"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <span className="text-sm text-muted-foreground">
                            Available
                          </span>
                          <Switch
                            checked={extra.available}
                            onCheckedChange={() =>
                              updateDoc(doc(db, "extras", extra.id), {
                                available: !extra.available,
                              })
                            }
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>

      <EditMenuItemDialog
        item={selectedItem}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSave={handleSaveItem}
      />

      <EditExtraDialog
        open={extraDialogOpen}
        onOpenChange={setExtraDialogOpen}
        extra={selectedExtra}
        onSave={handleSaveExtra}
      />
    </div>
  )
}
