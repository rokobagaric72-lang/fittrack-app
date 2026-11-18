"use client";

import { useState } from "react";
import { Menu } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { SidebarNav } from "./sidebar-nav";

export function MobileNav(props: { isOwner: boolean; isPlatformAdmin: boolean; unread: number; workspaceName: string }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="lg:hidden" aria-label="Navigation öffnen">
          <Menu />
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="bg-sidebar p-0 text-sidebar-foreground">
        <div className="border-b border-sidebar-border px-5 py-4">
          <SheetTitle asChild>
            <div>
              <Logo inverted />
            </div>
          </SheetTitle>
          <SheetDescription className="mt-2 truncate text-sidebar-muted">{props.workspaceName}</SheetDescription>
        </div>
        <SidebarNav {...props} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
