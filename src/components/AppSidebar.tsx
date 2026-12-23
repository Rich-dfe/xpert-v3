"use client";

import {
  Settings,
  Home,
  ChartSpline,
  UserRoundArrowLeft,
  HatGlasses,
  HardDriveDownload,
  CircleQuestionMark,
  ShieldCog,
  Blend,
  SlidersVertical,
  Stethoscope,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

//Menu items
const menuGroups = [
  {
    label: "Monitor",
    items: [
      {
        title: "Home",
        url: "/dashboard",
        icon: Home,
      },
      {
        title: "Charts",
        url: "/dashboard/loggers/data/charts",
        icon: ChartSpline,
      },
      {
        title: "Diagnostics",
        url: "/dashboard/loggers/data/diagnostics",
        icon: Stethoscope,
      },
      {
        title: "Audit",
        url: "/dashboard/loggers/data/audit",
        icon: HatGlasses,
      },
    ],
  },
  {
    label: "Configure",
    items: [
      {
        title: "Config",
        url: "/dashboard/loggers/settings/config",
        icon: Settings,
      },
      {
        title: "Calibration",
        url: "/dashboard/loggers/settings/calibration",
        icon: SlidersVertical,
      },
      {
        title: "Server Settings",
        url: "/dashboard/loggers/settings/server",
        icon: HardDriveDownload,
      },
    ],
  },
  {
    label: "Manage",
    items: [
      {
        title: "Groups",
        url: "/dashboard/loggers/manage/groups",
        icon: Blend,
      },
      {
        title: "Licenses",
        url: "/dashboard/loggers/manage/licenses",
        icon: ShieldCog,
      },
      {
        title: "Accounts",
        url: "/dashboard/loggers/manage/accounts",
        icon: UserRoundArrowLeft,
      },
      {
        title: "Help",
        url: "/dashboard/loggers/admin/help",
        icon: CircleQuestionMark,
      },
    ],
  },
];

const AppSidebar = () => {
  const pathname = usePathname();

  return (
    // The tooltips show the page names when the sidebar is collapsed to icons
    <TooltipProvider>
      <Sidebar collapsible="icon">
        <SidebarHeader className="py-4">
          <SidebarMenu>
            <SidebarMenuItem>
              <SidebarMenuButton asChild size="lg">
                <Link href="/dashboard">
                  <Image
                    src="/odyssey-mark.svg"
                    alt="Odyssey Logo"
                    width={32}
                    height={32}
                  />
                  <span className="grid leading-tight">
                    <span className="text-base font-semibold text-white">Xpert</span>
                    <span className="truncate text-xs">Dataflow Systems Ltd</span>
                  </span>
                </Link>
              </SidebarMenuButton>
            </SidebarMenuItem>
          </SidebarMenu>
        </SidebarHeader>

        <SidebarContent>
          {menuGroups.map((group) => (
            <SidebarGroup key={group.label}>
              <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.title}>
                      <SidebarMenuButton
                        asChild
                        isActive={pathname === item.url}
                        tooltip={item.title}
                        // Green marker and icon on the current page, as used in the mobile app
                        className="data-active:shadow-[inset_3px_0_0_var(--sidebar-primary)] data-active:[&>svg]:text-sidebar-primary"
                      >
                        <Link href={item.url}>
                          <item.icon />
                          <span>{item.title}</span>
                        </Link>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>
      </Sidebar>
    </TooltipProvider>
  );
};

export default AppSidebar;
