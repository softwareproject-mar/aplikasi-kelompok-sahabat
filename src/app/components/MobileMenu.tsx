import { Sheet, SheetContent, SheetHeader, SheetTitle } from "./ui/sheet";
import { User, Settings, Bookmark, Clock, HelpCircle } from "lucide-react";
import { Button } from "./ui/button";
import { Separator } from "./ui/separator";

interface MobileMenuProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MobileMenu({ open, onOpenChange }: MobileMenuProps) {
  const menuItems = [
    { icon: User, label: "My Profile", badge: null },
    { icon: Bookmark, label: "Saved Items", badge: "12" },
    { icon: Clock, label: "Recent Activity", badge: null },
    { icon: Settings, label: "Settings", badge: null },
    { icon: HelpCircle, label: "Help & Support", badge: null },
  ];

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="left" className="w-[280px] sm:w-[320px]">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <div className="mt-6">
          <div className="flex items-center gap-3 mb-6 p-3 rounded-lg bg-muted">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center text-white">
              <User className="h-6 w-6" />
            </div>
            <div>
              <p className="font-semibold">Guest User</p>
              <p className="text-sm text-muted-foreground">guest@example.com</p>
            </div>
          </div>
          <Separator className="my-4" />
          <nav className="space-y-1">
            {menuItems.map((item) => (
              <Button
                key={item.label}
                variant="ghost"
                className="w-full justify-start gap-3"
              >
                <item.icon className="h-5 w-5" />
                <span className="flex-1 text-left">{item.label}</span>
                {item.badge && (
                  <span className="px-2 py-0.5 rounded-full bg-primary text-primary-foreground text-xs">
                    {item.badge}
                  </span>
                )}
              </Button>
            ))}
          </nav>
        </div>
      </SheetContent>
    </Sheet>
  );
}
