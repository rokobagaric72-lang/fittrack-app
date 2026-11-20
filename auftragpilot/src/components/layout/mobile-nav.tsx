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
      <SheetContent side="left" className="glass w-[300px] p-0 text-foreground">
        <div className="px-5 pt-6 pb-2">
          <SheetTitle asChild>
            <div><Logo /></div>
          </SheetTitle>
          <SheetDescription className="mt-2 truncate text-[13px] text-muted-foreground">{props.workspaceName}</SheetDescription>
        </div>
        <SidebarNav {...props} onNavigate={() => setOpen(false)} />
      </SheetContent>
    </Sheet>
  );
}
