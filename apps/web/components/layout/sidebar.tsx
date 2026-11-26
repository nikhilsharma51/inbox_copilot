'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Inbox, Reply, AlertCircle, ShieldCheck } from 'lucide-react';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarRail,
} from '@/components/ui/sidebar';

const FOLDERS = [
    { id: 'all', label: 'All mail', icon: Inbox },
    { id: 'needs_reply', label: 'Needs reply', icon: Reply },
    { id: 'needs_review', label: 'Needs review', icon: AlertCircle },
] as const;

interface AppSidebarProps {
    counts?: Partial<Record<(typeof FOLDERS)[number]['id'], number>>;
}

export function AppSidebar({ counts = {} }: AppSidebarProps) {
    const searchParams = useSearchParams();
    const activeFilter = searchParams.get('filter') ?? 'all';

    return (
        <Sidebar collapsible="icon" aria-label="Mail folders">
            <SidebarHeader className="px-4 py-5">
                <div className="flex items-center gap-2.5">
                    <span
                        aria-hidden="true"
                        className="flex size-7 items-center justify-center rounded-[8px] bg-sidebar-primary text-sidebar-primary-foreground"
                    >
                        <Inbox className="size-4" strokeWidth={1.8} />
                    </span>
                    <span className="text-[15px] font-semibold tracking-[-0.01em] text-sidebar-accent-foreground group-data-[collapsible=icon]:hidden">
                        Inbox Copilot
                    </span>
                </div>
            </SidebarHeader>

            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel className="px-3 text-[12px] font-medium text-muted-foreground">
                        Folders
                    </SidebarGroupLabel>

                    <SidebarGroupContent>
                        <SidebarMenu>
                            {FOLDERS.map((item) => {
                                const isActive = activeFilter === item.id;
                                const count = counts[item.id] ?? 0;
                                const Icon = item.icon;

                                return (
                                    <SidebarMenuItem key={item.id}>
                                        <SidebarMenuButton
                                            asChild
                                            isActive={isActive}
                                            tooltip={item.label}
                                            className="h-10 rounded-[10px] px-3 text-[14px] font-medium"
                                        >
                                            <Link
                                                href={`/dashboard?filter=${item.id}`}
                                                aria-current={isActive ? 'page' : undefined}
                                            >
                                                <Icon className="size-[17px] shrink-0" strokeWidth={1.7} aria-hidden="true" />
                                                <span>{item.label}</span>
                                            </Link>
                                        </SidebarMenuButton>

                                        {count > 0 && (
                                            <SidebarMenuBadge
                                                aria-label={`${count} ${count === 1 ? 'item' : 'items'}`}
                                                className="rounded-md bg-sidebar-border px-1.5 text-[12px] font-semibold tabular-nums text-sidebar-primary"
                                            >
                                                {count}
                                            </SidebarMenuBadge>
                                        )}
                                    </SidebarMenuItem>
                                );
                            })}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>

            <SidebarFooter className="border-t border-sidebar-border px-4 py-4">
                <div className="flex gap-2.5 rounded-[12px] px-2 py-1 group-data-[collapsible=icon]:hidden">
                    <ShieldCheck
                        className="mt-0.5 size-4 shrink-0 text-sidebar-primary"
                        strokeWidth={1.7}
                        aria-hidden="true"
                    />
                    <p className="text-[13px] leading-[1.6] text-sidebar-foreground">
                        Drafts wait for your approval. Nothing is sent without you.
                    </p>
                </div>
            </SidebarFooter>

            <SidebarRail />
        </Sidebar>
    );
}