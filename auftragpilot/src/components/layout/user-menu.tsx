"use client";

import Link from "next/link";
import { Building2, Check, LogOut, Plus, UserRound } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { logoutAction, switchWorkspaceAction } from "@/server/actions/auth";

export function UserMenu({
  name,
  email,
  activeWorkspaceId,
  workspaces,
}: {
  name: string;
  email: string;
  activeWorkspaceId: string;
  workspaces: { id: string; name: string; roleLabel: string }[];
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className="flex cursor-pointer items-center gap-2 rounded-full p-0.5 outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label="Benutzermenü"
      >
        <Avatar name={name || email} className="size-9" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="truncate text-sm font-medium">{name || "Ihr Konto"}</p>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuLabel className="text-xs text-muted-foreground">Betriebe</DropdownMenuLabel>
        {workspaces.map((w) => (
          <DropdownMenuItem
            key={w.id}
            onSelect={() => {
              if (w.id !== activeWorkspaceId) void switchWorkspaceAction(w.id);
            }}
          >
            <Building2 />
            <span className="flex-1 truncate">
              {w.name}
              <span className="block text-xs text-muted-foreground">{w.roleLabel}</span>
            </span>
            {w.id === activeWorkspaceId && <Check className="text-primary" />}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem asChild>
          <Link href="/onboarding?neu=1">
            <Plus /> Weiteren Betrieb anlegen
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/einstellungen/konto">
            <UserRound /> Kontoeinstellungen
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => void logoutAction()}>
          <LogOut /> Abmelden
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
